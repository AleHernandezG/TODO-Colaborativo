import { exec } from 'node:child_process'
import { promisify } from 'node:util'

import { createAdminClient, IMAGE_BUCKETS } from './lib/supabase-admin.mjs'
import {
  countBuildsInMonth,
  formatUsageLine,
  parseDatabaseSize,
  usageLevel,
} from './lib/usage-report.ts'

const run = promisify(exec)
const admin = createAdminClient('usage')
const CLI_LIMITS = { timeout: 60000, maxBuffer: 16 * 1024 * 1024 }

async function measureDatabase() {
  const { stdout } = await run('npx supabase inspect db db-stats --remote', CLI_LIMITS)
  const size = parseDatabaseSize(stdout)
  if (size === null) throw new Error('la CLI de Supabase no devolvió «Database Size»')
  return size
}

async function measureStorage() {
  let bytes = 0
  for (const bucket of IMAGE_BUCKETS) {
    const folders = await admin.listFolder(bucket, '')
    const contents = await Promise.all(
      folders
        .filter((entry) => entry.id === null)
        .map((folder) => admin.listFolder(bucket, folder.name)),
    )
    for (const file of [...folders, ...contents.flat()]) bytes += file.metadata?.size ?? 0
  }
  return bytes / (1024 * 1024)
}

async function measureBuilds() {
  const { stdout } = await run(
    'npx eas-cli build:list --platform android --limit 50 --json --non-interactive',
    CLI_LIMITS,
  )
  return countBuildsInMonth(JSON.parse(stdout.slice(stdout.indexOf('['))), new Date())
}

const quotas = [
  { name: 'Supabase, base de datos', limit: 500, unit: 'MB', measure: measureDatabase },
  { name: 'Supabase, fotos', limit: 1024, unit: 'MB', measure: measureStorage },
  { name: 'Supabase, usuarios', limit: 50000, unit: 'al mes', measure: admin.countUsers },
  { name: 'EAS, builds de Android', limit: 15, unit: 'este mes', measure: measureBuilds },
]

const results = await Promise.allSettled(quotas.map(({ measure }) => measure()))
const lines = quotas.map((quota, index) => ({
  ...quota,
  used: results[index].status === 'fulfilled' ? results[index].value : null,
}))

console.log(`Consumo de los planes gratuitos, ${new Date().toISOString().slice(0, 10)}\n`)
for (const line of lines) console.log(`  ${formatUsageLine(line)}`)
results.forEach((result, index) => {
  if (result.status === 'rejected') {
    console.log(`\n  ${quotas[index].name}: ${result.reason.message.slice(0, 300)}`)
  }
})

console.log(`
Los usuarios son todos los creados, no los activos del mes: el gasto real es igual o menor.

Esto no se puede medir desde aquí y se mira en los paneles:
  tráfico y mensajes de Realtime   https://supabase.com/dashboard/org/_/usage
  updates por aire                 https://expo.dev/settings/billing
  errores de Sentry                https://sentry.io/settings/billing/overview/`)

process.exitCode = lines.some((line) => usageLevel(line) !== 'ok') ? 2 : 0
