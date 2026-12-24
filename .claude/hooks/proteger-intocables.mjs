#!/usr/bin/env node
import { resolve } from 'node:path'

import { isTerminal, readPayload } from './lib/payload.mjs'
import {
  findProtectedArea,
  isAcceptedAdr,
  isEnvFile,
  projectDir,
  toProjectPath,
} from './lib/protected-paths.mjs'
import { parseCommands } from './lib/shell.mjs'

const ADR_REASON =
  'Es un ADR aceptado y no se edita. Escribe un ADR nuevo con la skill `adr` que lo sustituya, ' +
  'y en este solo cambia la línea de estado a «Sustituido por ADR-NNNN».'

const PATTERN_FIRST = new Set(['grep', 'egrep', 'fgrep', 'rg', 'sed', 'awk', 'select-string'])
const READERS = new Set([
  ...PATTERN_FIRST,
  'cat',
  'less',
  'more',
  'head',
  'tail',
  'bat',
  'type',
  'source',
  '.',
  'strings',
  'xxd',
  'od',
  'base64',
  'sort',
  'cut',
  'diff',
  'nano',
  'vim',
  'vi',
  'code',
  'notepad',
  'get-content',
  'gc',
  'copy-item',
  'cp',
  'curl',
])
const WRITES_EVERY_PATH = new Set([
  'rm',
  'mv',
  'tee',
  'truncate',
  'del',
  'ri',
  'mi',
  'set-content',
  'add-content',
  'clear-content',
  'out-file',
  'tee-object',
  'remove-item',
  'move-item',
])
const WRITES_LAST_PATH = new Set(['cp', 'copy', 'copy-item', 'install', 'ln'])
const INLINE_ENV_ACCESS =
  /(?:readFile|writeFile|appendFile|copyFile|createReadStream|createWriteStream|open|read_text|Path|ReadAllText)(?:Sync)?\s*\(\s*r?["'`](?:\.[\\/])?\.env(?!\.example)(?:\.[\w-]+)?["'`]/

function onlyTouchesStatusLine(toolName, toolInput) {
  const edits =
    toolName === 'MultiEdit'
      ? (toolInput.edits ?? [])
      : toolName === 'Edit'
        ? [{ old_string: toolInput.old_string, new_string: toolInput.new_string }]
        : null
  if (!edits || edits.length === 0) return false
  return edits.every(
    ({ old_string: before = '', new_string: after = '' }) =>
      !before.includes('\n') &&
      !after.includes('\n') &&
      /Estado/.test(before) &&
      /Estado/.test(after),
  )
}

function pathArguments({ name, args }) {
  const values = args.filter((arg) => !arg.startsWith('-'))
  const hasExplicitPattern = args.some((arg) => /^-(e|f|Pattern)$/i.test(arg))
  return PATTERN_FIRST.has(name) && !hasExplicitPattern ? values.slice(1) : values
}

function writtenPaths(command) {
  const { name, args, redirects } = command
  const paths = redirects
    .filter(({ operator }) => operator.startsWith('>'))
    .map(({ target }) => target)
  const values = pathArguments(command)
  if (WRITES_EVERY_PATH.has(name)) paths.push(...values)
  if (WRITES_LAST_PATH.has(name)) paths.push(...values.slice(-1))
  if (name === 'sed' && args.some((arg) => /^(-[a-zA-Z]*i|--in-place)/.test(arg))) {
    paths.push(...values)
  }
  return paths
}

function readPaths(command) {
  const paths = command.redirects
    .filter(({ operator }) => operator === '<')
    .map(({ target }) => target)
  if (READERS.has(command.name)) paths.push(...pathArguments(command))
  return paths
}

function regeneratesTypes({ name, args }) {
  return (name === 'supabase' || name.startsWith('supabase@')) && args[0] === 'gen'
}

function findBlockedByTerminal(payload) {
  const text = payload.tool_input?.command
  if (typeof text !== 'string') return null
  if (INLINE_ENV_ACCESS.test(text)) {
    return { path: '.env', reason: findProtectedArea('.env').reason }
  }

  let cwd = payload.cwd ?? projectDir
  for (const command of parseCommands(text, payload.tool_name)) {
    if (['cd', 'pushd', 'set-location', 'sl'].includes(command.name)) {
      const target = command.args.find((arg) => !arg.startsWith('-'))
      if (target) cwd = resolve(projectDir, toProjectPath(target, cwd))
      continue
    }
    for (const target of readPaths(command)) {
      const path = toProjectPath(target, cwd)
      if (isEnvFile(path)) return { path, reason: findProtectedArea(path).reason }
    }
    for (const target of writtenPaths(command)) {
      const path = toProjectPath(target, cwd)
      const area = findProtectedArea(path)
      if (area && !(path.endsWith('db.types.ts') && regeneratesTypes(command))) {
        return { path, reason: area.reason }
      }
      if (isAcceptedAdr(path)) return { path, reason: ADR_REASON }
    }
  }
  return null
}

function findBlockedByEditor(payload) {
  const toolInput = payload.tool_input ?? {}
  if (typeof toolInput.file_path !== 'string') return null
  const path = toProjectPath(toolInput.file_path)
  if (path.startsWith('..')) return null
  const area = findProtectedArea(path)
  if (area) return { path, reason: area.reason }
  if (isAcceptedAdr(path) && !onlyTouchesStatusLine(payload.tool_name, toolInput)) {
    return { path, reason: ADR_REASON }
  }
  return null
}

const payload = readPayload()
if (!payload) process.exit(0)

const blocked = isTerminal(payload) ? findBlockedByTerminal(payload) : findBlockedByEditor(payload)
if (blocked) {
  process.stderr.write(`Bloqueado: ${blocked.path}. ${blocked.reason}\n`)
  process.exit(2)
}
process.exit(0)
