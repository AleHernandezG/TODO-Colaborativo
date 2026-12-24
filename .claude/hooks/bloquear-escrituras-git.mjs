#!/usr/bin/env node
import { decide, readPayload } from './lib/payload.mjs'
import { parseCommands } from './lib/shell.mjs'

const BLOCKED_GIT_SUBCOMMANDS = new Set([
  'commit',
  'push',
  'merge',
  'rebase',
  'tag',
  'cherry-pick',
  'revert',
  'am',
  'filter-branch',
  'filter-repo',
])
const GIT_OPTIONS_WITH_VALUE = new Set([
  '-C',
  '-c',
  '--git-dir',
  '--work-tree',
  '--namespace',
  '--exec-path',
  '--config-env',
])
const BLOCKED_GH_COMMANDS = new Map([
  ['pr', new Set(['create', 'merge', 'comment', 'review', 'edit', 'close', 'reopen', 'ready'])],
  ['issue', new Set(['create', 'comment', 'edit', 'close', 'reopen', 'delete', 'transfer'])],
  ['repo', new Set(['create', 'delete', 'edit', 'fork', 'rename', 'archive'])],
  ['release', new Set(['create', 'delete', 'edit', 'upload'])],
  ['gist', new Set(['create', 'delete', 'edit'])],
  ['label', new Set(['create', 'delete', 'edit', 'clone'])],
  ['secret', new Set(['set', 'delete'])],
  ['variable', new Set(['set', 'delete'])],
  ['workflow', new Set(['run', 'enable', 'disable'])],
  ['run', new Set(['rerun', 'cancel', 'delete'])],
])
const GH_API_WRITE_FLAGS = new Set(['-f', '-F', '--field', '--raw-field', '--input'])

function findDiscardedWork(subcommand, args) {
  const has = (...flags) => args.some((arg) => flags.includes(arg))
  const hasShort = (letter) => args.some((arg) => new RegExp(`^-[a-zA-Z]*${letter}`).test(arg))
  if (subcommand === 'reset') return has('--hard') ? 'git reset --hard' : null
  if (subcommand === 'clean') {
    const isDryRun = hasShort('n') || has('--dry-run')
    return !isDryRun && (hasShort('f') || has('--force')) ? 'git clean -f' : null
  }
  if (subcommand === 'checkout') {
    return has('--', '.', '-f', '--force') ? 'git checkout de ficheros' : null
  }
  if (subcommand === 'restore') {
    const onlyIndex = has('--staged', '-S') && !has('--worktree', '-W')
    return onlyIndex ? null : 'git restore'
  }
  if (subcommand === 'stash') {
    return ['drop', 'clear'].includes(args[0]) ? `git stash ${args[0]}` : null
  }
  if (subcommand === 'branch') return hasShort('D') ? 'git branch -D' : null
  return null
}

function findBlockedGitCommand(args) {
  let index = 0
  while (index < args.length) {
    const token = args[index]
    if (!token.startsWith('-')) {
      const subcommand = token.toLowerCase()
      if (BLOCKED_GIT_SUBCOMMANDS.has(subcommand)) {
        return { kind: 'history', label: `git ${subcommand}` }
      }
      const discarded = findDiscardedWork(subcommand, args.slice(index + 1))
      return discarded ? { kind: 'discard', label: discarded } : null
    }
    const [flag] = token.split('=')
    index += !token.includes('=') && GIT_OPTIONS_WITH_VALUE.has(flag) ? 2 : 1
  }
  return null
}

function isGhApiWrite(args) {
  const methodIndex = args.findIndex((arg) => /^(-X|--method)/.test(arg))
  const methodArg = args[methodIndex] ?? ''
  const method = /^(-X|--method)$/.test(methodArg)
    ? args[methodIndex + 1]
    : methodArg.replace(/^(-X|--method=)/, '')
  if (method) return method.toUpperCase() !== 'GET'
  return args.some((arg) => GH_API_WRITE_FLAGS.has(arg.split('=')[0]))
}

function findBlockedGhCommand(args) {
  const [group, action] = args.map((arg) => arg.toLowerCase())
  if (group === 'api') {
    return isGhApiWrite(args.slice(1))
      ? { kind: 'history', label: 'gh api (con método de escritura o cuerpo)' }
      : null
  }
  return BLOCKED_GH_COMMANDS.get(group)?.has(action)
    ? { kind: 'history', label: `gh ${group} ${action}` }
    : null
}

const EAS_READ_ONLY = new Set([
  'whoami',
  'config',
  'diagnostics',
  'project:info',
  'fingerprint:compare',
])
const BLOCKED_SUPABASE_COMMANDS = new Map([
  ['db', new Set(['push', 'reset'])],
  ['migration', new Set(['repair', 'up', 'squash'])],
  ['functions', new Set(['deploy', 'delete'])],
  ['secrets', new Set(['set', 'unset'])],
  ['storage', new Set(['rm', 'cp', 'mv'])],
])

function findBlockedEasCommand(args) {
  const subcommand = args.find((arg) => !arg.startsWith('-'))?.toLowerCase()
  if (!subcommand) return null
  if (EAS_READ_ONLY.has(subcommand) || /:(list|view|inspect)$/.test(subcommand)) return null
  return { kind: 'release', label: `eas ${subcommand}` }
}

function findBlockedSupabaseCommand(args) {
  const [group, action] = args.filter((arg) => !arg.startsWith('-')).map((arg) => arg.toLowerCase())
  return BLOCKED_SUPABASE_COMMANDS.get(group)?.has(action)
    ? { kind: 'release', label: `supabase ${group} ${action}` }
    : null
}

function findBlockedMaestroCommand(args) {
  const subcommand = args.find((arg) => !arg.startsWith('-'))?.toLowerCase()
  return subcommand === 'cloud' ? { kind: 'paid', label: 'maestro cloud' } : null
}

function findBlockedAdbCommand(args) {
  let index = 0
  let targetsEmulator = false
  while (index < args.length && args[index].startsWith('-')) {
    if (args[index] === '-e') targetsEmulator = true
    if (args[index] === '-s') targetsEmulator = /^emulator-\d+$/.test(args[index + 1] ?? '')
    index += ['-s', '-t', '-H', '-P', '-L'].includes(args[index]) ? 2 : 1
  }
  if (targetsEmulator) return null
  const rest = args.slice(index).join(' ').toLowerCase()
  if (/^uninstall\b|^shell\b.*\b(pm|cmd package) uninstall\b/.test(rest)) {
    return { kind: 'device', label: 'adb uninstall' }
  }
  if (/^shell\b.*\b(pm|cmd package) clear\b/.test(rest)) {
    return { kind: 'clear-data', label: 'adb shell pm clear' }
  }
  return null
}

function findBlocked({ name, args }) {
  if (name === 'git') return findBlockedGitCommand(args)
  if (name === 'gh') return findBlockedGhCommand(args)
  if (/^eas(-cli)?(@.*)?$/.test(name)) return findBlockedEasCommand(args)
  if (/^supabase(@.*)?$/.test(name)) return findBlockedSupabaseCommand(args)
  if (name === 'maestro') return findBlockedMaestroCommand(args)
  if (name === 'adb') return findBlockedAdbCommand(args)
  return null
}

const REASONS = {
  history: (label) =>
    `Bloqueado por la regla 4 de CLAUDE.md: \`${label}\` lo ejecuta solo Alejandro. ` +
    'Deja los cambios en el árbol de trabajo y entrégale git status, qué entra y qué no, el mensaje de commit en inglés y las órdenes exactas.',
  release: (label) =>
    `Bloqueado por la regla 4 de CLAUDE.md: \`${label}\` lo ejecuta solo Alejandro. ` +
    'Publica o cambia algo fuera del repo (EAS o el proyecto de Supabase). Prepara la orden exacta y la comprobación previa (skills publicar-version o aplicar-migracion) y entrégasela.',
  discard: (label) =>
    `Bloqueado: \`${label}\` tira trabajo que no está en ningún commit, y en el árbol puede haber cambios de Alejandro. ` +
    'Para deshacer algo tuyo, edita ese fichero. Para apartar cambios, díselo.',
  paid: (label) =>
    `Bloqueado: \`${label}\` sube el APK a Maestro Cloud, que es de pago (regla 3 de CLAUDE.md). Para probar en el móvil, docs/guias/e2e-con-maestro.md.`,
  device: (label) =>
    `Bloqueado: \`${label}\` borra la app y sus datos del móvil conectado, que es de una persona. Para cambiar de APK, \`adb install -r\`. En un emulador, \`adb -s emulator-5554\`.`,
  'clear-data': (label) =>
    `\`${label}\` borra la sesión y las listas de la app en el móvil conectado. En uno con listas de verdad se pregunta antes. En un emulador, \`adb -s emulator-5554\` no pregunta.`,
}

const payload = readPayload()
const command = payload?.tool_input?.command
if (typeof command !== 'string') process.exit(0)

for (const parsed of parseCommands(command, payload.tool_name)) {
  const blocked = findBlocked(parsed)
  if (!blocked) continue
  const needsConfirmation = blocked.kind === 'clear-data'
  const suffix = needsConfirmation
    ? ''
    : ` Si quiere que se lance desde aquí, que lo escriba él con \`! <orden>\` en el prompt.`
  decide(needsConfirmation ? 'ask' : 'deny', REASONS[blocked.kind](blocked.label) + suffix)
  break
}
process.exit(0)
