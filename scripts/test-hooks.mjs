#!/usr/bin/env node
import { Buffer } from 'node:buffer'
import { spawnSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { assessPackage } from '../.claude/hooks/lib/dependencies.mjs'

const projectDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const hooksDir = join(projectDir, '.claude', 'hooks')

const GIT = 'git '
const GH = 'gh '

function runHook(hook, payload, args = []) {
  const result = spawnSync(process.execPath, [join(hooksDir, hook), ...args], {
    input: JSON.stringify(payload),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: projectDir },
  })
  const denied =
    result.status === 2 || /"permissionDecision"\s*:\s*"deny"/.test(result.stdout ?? '')
  const asked = /"permissionDecision"\s*:\s*"ask"/.test(result.stdout ?? '')
  return {
    denied,
    asked,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    status: result.status,
  }
}

const gitCases = [
  ['bash -c "' + GIT + 'push"', true],
  ['cmd //c "' + GIT + 'push"', true],
  ['timeout 30 ' + GIT + 'push', true],
  ['echo "$(' + GIT + 'push)"', true],
  ['npm test & ' + GIT + 'push', true],
  [GIT + 'reset --hard HEAD', true],
  [GIT + 'clean -fd', true],
  [GIT + 'checkout -- src/app/index.tsx', true],
  [GIT + 'checkout .', true],
  [GIT + 'restore src/app/index.tsx', true],
  [GIT + 'stash drop', true],
  [GIT + 'branch -D feat/x', true],
  [GIT + 'reset HEAD src/app/index.tsx', false],
  [GIT + 'clean -nd', false],
  [GIT + 'restore --staged src/app/index.tsx', false],
  [GIT + 'branch --list', false],
  ['echo "' + GIT + 'push lo lanza Alejandro"', false],
  ['grep -rn "' + GIT + 'commit" docs', false],
  ['adb -s emulator-5554 ' + 'uninstall com.x', false],
  [GIT + 'commit -m "x"', true],
  [GIT + 'push origin main', true],
  [GIT + 'tag v1.0.0', true],
  [GIT + 'merge feat/x', true],
  [GIT + 'rebase main', true],
  ['cd src && ' + GIT + 'commit -am x', true],
  [GIT + '-C . ' + 'push', true],
  [GIT + '-c user.name=x ' + 'commit -m y', true],
  ['FOO=1 ' + GIT + 'push', true],
  [GH + 'pr create --title x', true],
  [GH + 'pr merge 12', true],
  [GH + 'api -X POST repos/x/y/issues', true],
  [GH + 'api repos/x/y/issues -f title=x', true],
  ['eas ' + 'update --branch preview -m x', true],
  ['npx eas-cli ' + 'build --profile preview', true],
  ['npx -y eas-cli@latest ' + 'submit', true],
  ['eas ' + 'env:create --name X', true],
  ['npx supabase ' + 'db push', true],
  ['supabase ' + 'db reset --linked', true],
  ['npx supabase ' + 'migration repair --status applied 1', true],
  ['maestro ' + 'cloud app.apk .maestro', true],
  ['adb ' + 'uninstall com.alejandrohernandez.listacompra', true],
  ['adb -s 1e5b87b9 ' + 'uninstall com.x', true],
  ['adb shell pm ' + 'uninstall com.x', true],
  ['maestro test .maestro/pin-unirse.yaml', false],
  ['adb install -r app.apk', false],
  ['adb shell dumpsys package com.x', false],
  ['eas whoami', false],
  ['eas build:list --limit 5', false],
  ['eas update:list', false],
  ['npx supabase gen types typescript --remote', false],
  ['npx supabase migration list', false],
  ['npx expo export --platform android', false],
  [GIT + 'status', false],
  [GIT + 'log --oneline -5', false],
  [GIT + 'diff --stat', false],
  [GIT + 'stash list', false],
  [GH + 'pr view 12', false],
  [GH + 'api repos/x/y/pulls', false],
  ['npm run lint', false],
  ['echo ' + 'commit', false],
]

const confirmCases = [
  ['adb shell pm clear com.x', true],
  ['adb -s 1e5b87b9 shell pm clear com.x', true],
  ['adb -s emulator-5554 shell pm clear com.x', false],
  ['adb -e shell pm clear com.x', false],
]

const migration = 'supabase/migrations/20261012130000_recipes_isolation_and_archived_members.sql'
const untrackedMigration = 'supabase/migrations/29991231000000_new_draft.sql'
const acceptedAdr = 'docs/adr/ADR-0001-eleccion-de-backend.md'
const acceptedAdrBoldStatus = 'docs/adr/ADR-0002-modelo-de-sesion-y-rls.md'
const acceptedAdrBoldLabel = 'docs/adr/ADR-0026-pin-fuera-de-members-y-recuperacion-de-identidad.md'

const protectCases = [
  [
    'escribir .env',
    { tool_name: 'Write', tool_input: { file_path: '.env', content: 'X=1' } },
    true,
  ],
  [
    'escribir .env.local',
    { tool_name: 'Write', tool_input: { file_path: '.env.local', content: 'X=1' } },
    true,
  ],
  [
    'escribir .env.example',
    { tool_name: 'Write', tool_input: { file_path: '.env.example', content: 'X=' } },
    false,
  ],
  [
    'editar db.types.ts',
    {
      tool_name: 'Edit',
      tool_input: { file_path: 'src/shared/lib/db.types.ts', old_string: 'a', new_string: 'b' },
    },
    true,
  ],
  [
    'editar una migración que ya está en git',
    { tool_name: 'Edit', tool_input: { file_path: migration, old_string: 'a', new_string: 'b' } },
    true,
  ],
  [
    'escribir una migración nueva sin añadir a git',
    { tool_name: 'Write', tool_input: { file_path: untrackedMigration, content: 'select 1;' } },
    false,
  ],
  [
    'reescribir un ADR aceptado',
    { tool_name: 'Write', tool_input: { file_path: acceptedAdr, content: '# x' } },
    true,
  ],
  [
    'editar el cuerpo de un ADR aceptado',
    {
      tool_name: 'Edit',
      tool_input: { file_path: acceptedAdr, old_string: '## Contexto', new_string: '## Otro' },
    },
    true,
  ],
  [
    'editar el cuerpo de un ADR con «Estado: **Aceptado**»',
    {
      tool_name: 'Edit',
      tool_input: { file_path: acceptedAdrBoldStatus, old_string: 'x', new_string: 'y' },
    },
    true,
  ],
  [
    'editar el cuerpo de un ADR con «**Estado:** Aceptado»',
    {
      tool_name: 'Edit',
      tool_input: { file_path: acceptedAdrBoldLabel, old_string: 'x', new_string: 'y' },
    },
    true,
  ],
  [
    'cambiar solo la línea Estado de un ADR aceptado',
    {
      tool_name: 'Edit',
      tool_input: {
        file_path: acceptedAdr,
        old_string: '- Estado: Aceptado',
        new_string: '- Estado: Sustituido por [ADR-0099](ADR-0099-x.md)',
      },
    },
    false,
  ],
  [
    'escribir un ADR nuevo',
    {
      tool_name: 'Write',
      tool_input: { file_path: 'docs/adr/ADR-0999-prueba.md', content: '- Estado: Propuesto' },
    },
    false,
  ],
  [
    'editar código normal',
    {
      tool_name: 'Edit',
      tool_input: { file_path: 'src/app/index.tsx', old_string: 'a', new_string: 'b' },
    },
    false,
  ],
]

const ENV = '.env'
const TYPES = 'src/shared/lib/db.types.ts'
const generateTypes = 'npx supabase gen types typescript --remote > ' + TYPES

const protectCommandCases = [
  ['cat ' + ENV, true],
  ['cat ./' + ENV + '.local', true],
  ['cat ' + ENV + '*', true],
  ['cd src && cat ../' + ENV, true],
  ['grep SUPABASE ' + ENV, true],
  ['bash -c "cat ' + ENV + '"', true],
  ['cp ' + ENV + ' copia.txt', true],
  ['echo X=1 >> ' + ENV, true],
  ['source ' + ENV, true],
  ['Get-Content ' + ENV, true],
  ["node -e \"require('fs').readFileSync('" + ENV + '\')"', true],
  ["sed -i 's/a/b/' " + TYPES, true],
  ['rm ' + migration, true],
  ['echo x > ' + acceptedAdr, true],
  [generateTypes, false],
  ['cat ' + ENV + '.example', false],
  ['ls -la ' + ENV, false],
  [GIT + 'check-ignore ' + ENV, false],
  ['node --env-file=' + ENV + ' scripts/auth-users.mjs', false],
  ['grep -rn "' + ENV + '" docs', false],
  ['node -e "console.log(process.env.PATH)"', false],
  ['cat ' + migration, false],
  ['cat ' + acceptedAdr, false],
  ['grep -n x ' + TYPES, false],
]

const fakeSupabaseSecret = 'sb_' + 'secret_' + 'A1b2C3d4E5f6G7h8I9j0K1l2'
const fakeGithubToken = 'gh' + 'p_' + 'a'.repeat(36)
const fakePrivateKey = '-----BEGIN ' + 'PRIVATE KEY-----'

const fakeJwt = (role) =>
  [
    { alg: 'HS256', typ: 'JWT' },
    { iss: 'supabase', role },
  ]
    .map((part) => Buffer.from(JSON.stringify(part)).toString('base64url'))
    .concat('firma-de-mentira')
    .join('.')
const fakeConnection = (password) =>
  'postgres' + '://postgres:' + password + '@db.x.co:5432/postgres'

const secretCases = [
  [
    'service key en JWT',
    { tool_name: 'Write', tool_input: { file_path: 'x.ts', content: fakeJwt('service_role') } },
    true,
  ],
  [
    'clave anónima en JWT',
    { tool_name: 'Write', tool_input: { file_path: 'x.ts', content: fakeJwt('anon') } },
    false,
  ],
  [
    'conexión a Postgres con contraseña',
    {
      tool_name: 'Write',
      tool_input: { file_path: 'x.md', content: fakeConnection('k'.repeat(14)) },
    },
    true,
  ],
  [
    'conexión a Postgres con marcador',
    {
      tool_name: 'Write',
      tool_input: { file_path: 'x.md', content: fakeConnection('[YOUR-PASSWORD]') },
    },
    false,
  ],
  [
    'secret key en una orden',
    { tool_name: 'Bash', tool_input: { command: 'X=' + fakeSupabaseSecret + ' node x.mjs' } },
    true,
  ],
  [
    'variable en una orden',
    { tool_name: 'Bash', tool_input: { command: 'TOKEN="$SUPABASE_SECRET_KEY_LOCAL" node x.mjs' } },
    false,
  ],
  [
    'secret key de Supabase',
    { tool_name: 'Write', tool_input: { file_path: 'scripts/x.mjs', content: fakeSupabaseSecret } },
    true,
  ],
  [
    'token de GitHub en un Edit',
    {
      tool_name: 'Edit',
      tool_input: { file_path: 'scripts/x.mjs', old_string: 'a', new_string: fakeGithubToken },
    },
    true,
  ],
  [
    'clave privada',
    { tool_name: 'Write', tool_input: { file_path: 'x.pem', content: fakePrivateKey } },
    true,
  ],
  [
    'clave asignada a mano',
    {
      tool_name: 'Write',
      tool_input: { file_path: 'x.ts', content: `const apiKey = "${'z'.repeat(24)}"` },
    },
    true,
  ],
  [
    'valor falso de test',
    {
      tool_name: 'Write',
      tool_input: { file_path: 'x.test.ts', content: 'const apiKey = "test-key"' },
    },
    false,
  ],
  [
    'nombres en .env.example',
    {
      tool_name: 'Write',
      tool_input: { file_path: '.env.example', content: 'SUPABASE_SECRET_KEY=sb_secret_...' },
    },
    false,
  ],
  [
    'publishable key',
    {
      tool_name: 'Write',
      tool_input: { file_path: 'x.ts', content: 'EXPO_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_' },
    },
    false,
  ],
]

const dependencyCases = [
  ['npm install zod', true],
  ['npm i -D vitest', true],
  ['npx expo install expo-haptics', true],
  ['npx expo install --fix', true],
  ['npm update', true],
  ['cd src && npm add zod', true],
  ['npm install github:x/y', true],
  ['npm ci', false],
  ['npm ci --dry-run', false],
  ['npm install', false],
  ['npm install --dry-run zod', false],
  ['npx expo install --check', false],
  ['npm run lint', false],
]

const now = Date.parse('2026-12-24T00:00:00Z')
const packument = (license, published) => ({
  'dist-tags': { latest: '1.0.0' },
  time: { '1.0.0': published, modified: published },
  versions: { '1.0.0': { license } },
})
const assess = (license, published, downloads) =>
  assessPackage({ name: 'x', range: '' }, packument(license, published), downloads, now).warnings
const assessmentCases = [
  ['paquete sano, sin avisos', assess('MIT', '2026-10-01', 50000), 0],
  ['licencia GPL', assess('GPL-3.0', '2026-10-01', 50000), 1],
  ['versión de hace tres días', assess('MIT', '2026-12-21', 50000), 1],
  ['pocas descargas', assess('MIT', '2026-10-01', 12), 1],
  ['abandonado', assess('MIT', '2023-01-01', 50000), 1],
]

let failures = 0
let total = 0

function check(label, actual, expected) {
  total += 1
  if (actual === expected) {
    process.stdout.write(`  ok    ${label}\n`)
  } else {
    failures += 1
    process.stdout.write(`  FALLO ${label}: se esperaba ${expected}, salió ${actual}\n`)
  }
}

process.stdout.write('bloquear-escrituras-git.mjs\n')
for (const tool of ['Bash', 'PowerShell']) {
  for (const [command, expected] of gitCases) {
    const { denied } = runHook('bloquear-escrituras-git.mjs', {
      tool_name: tool,
      tool_input: { command },
    })
    check(`${tool}: ${command}`, denied, expected)
  }
}

for (const [command, expected] of confirmCases) {
  const { asked } = runHook('bloquear-escrituras-git.mjs', {
    tool_name: 'Bash',
    tool_input: { command },
  })
  check(`pregunta: ${command}`, asked, expected)
}

process.stdout.write('proteger-intocables.mjs\n')
for (const tool of ['Bash', 'PowerShell']) {
  for (const [command, expected] of protectCommandCases) {
    const payload = { tool_name: tool, cwd: projectDir, tool_input: { command } }
    check(`${tool}: ${command}`, runHook('proteger-intocables.mjs', payload).denied, expected)
  }
}
for (const [label, payload, expected] of protectCases) {
  check(label, runHook('proteger-intocables.mjs', payload).denied, expected)
}

process.stdout.write('bloquear-secretos.mjs\n')
for (const [label, payload, expected] of secretCases) {
  check(label, runHook('bloquear-secretos.mjs', payload).denied, expected)
}

process.stdout.write('revisar-dependencias.mjs\n')
const unreachableRegistry = 'http://127.0.0.1:9'
for (const [command, expected] of dependencyCases) {
  const payload = { tool_name: 'Bash', tool_input: { command } }
  const { asked } = runHook('revisar-dependencias.mjs', payload, [unreachableRegistry])
  check(`pregunta: ${command}`, asked, expected)
}
for (const [label, warnings, expected] of assessmentCases) check(label, warnings.length, expected)

process.stdout.write('cargar-estado.mjs\n')
const state = runHook('cargar-estado.mjs', { source: 'startup' })
check('imprime el bloque «## Estado» del ROADMAP', /^## Estado/m.test(state.stdout), true)

process.stdout.write(`\n${total - failures}/${total} comprobaciones en verde\n`)
process.exit(failures === 0 ? 0 : 1)
