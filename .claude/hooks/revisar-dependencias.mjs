#!/usr/bin/env node
import { assessPackage, findDependencyChanges, parseSpec } from './lib/dependencies.mjs'
import { decide, readPayload } from './lib/payload.mjs'
import { parseCommands } from './lib/shell.mjs'

const registry = process.argv[2] ?? 'https://registry.npmjs.org'
const REMINDER =
  'Regla 2: compara al menos dos opciones, apunta la versión en docs/tecnica/STACK.md y deja package-lock.json en el mismo cambio.'

async function fetchJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

async function fetchWeeklyDownloads(name) {
  try {
    const body = await fetchJson(`https://api.npmjs.org/downloads/point/last-week/${name}`)
    return body?.downloads ?? null
  } catch {
    return null
  }
}

async function describePackage(spec) {
  const parsed = parseSpec(spec)
  if (!parsed.name) return { line: `- ${spec}: no viene del registro de npm, revísalo a mano` }
  let packument
  try {
    packument = await fetchJson(`${registry}/${parsed.name.replace('/', '%2F')}`)
  } catch (error) {
    return { line: `- ${spec}: no se pudo consultar el registro (${error.message})` }
  }
  if (!packument) return { missing: parsed.name }
  const downloads = await fetchWeeklyDownloads(parsed.name)
  const { summary, warnings } = assessPackage(parsed, packument, downloads, Date.now())
  return { line: [`- ${summary}`, ...warnings.map((text) => `  aviso: ${text}`)].join('\n') }
}

const payload = readPayload()
const command = payload?.tool_input?.command
if (typeof command !== 'string') process.exit(0)

const changes = parseCommands(command, payload.tool_name).map(findDependencyChanges)
const bulk = changes.map((change) => change.bulk).find(Boolean)
const packages = [...new Set(changes.flatMap((change) => change.packages))]

if (packages.length > 0) {
  const results = await Promise.all(packages.map(describePackage))
  const missing = results.map((result) => result.missing).filter(Boolean)
  if (missing.length > 0) {
    decide('deny', `Bloqueado: ${missing.join(', ')} no existe en npm. Comprueba el nombre.`)
  } else {
    const lines = results.map((result) => result.line).join('\n')
    decide('ask', `Vas a cambiar dependencias:\n${lines}\n${REMINDER}`)
  }
} else if (bulk) {
  decide(
    'ask',
    `\`${bulk}\` cambia varias versiones de golpe y puede traer código nativo. ${REMINDER}`,
  )
}
