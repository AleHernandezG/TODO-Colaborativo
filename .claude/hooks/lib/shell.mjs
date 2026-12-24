const KEYWORDS = new Set([
  'if',
  'then',
  'else',
  'elif',
  'do',
  'while',
  'until',
  'time',
  '!',
  '{',
  '}',
])
const WRAPPERS = new Set([
  'env',
  'command',
  'exec',
  'builtin',
  'nohup',
  'sudo',
  'winpty',
  'nice',
  'timeout',
  'xargs',
  'call',
  'start-process',
])
const POSIX_SHELLS = new Set(['bash', 'sh', 'zsh', 'dash'])
const POWERSHELLS = new Set(['powershell', 'pwsh'])
const MAX_DEPTH = 5

class UnbalancedQuotes extends Error {}

export function programName(word) {
  return (word ?? '')
    .replace(/^.*[\\/]/, '')
    .replace(/\.(exe|cmd|bat)$/i, '')
    .toLowerCase()
}

function findClosingParen(text, start) {
  let depth = 1
  let quote = null
  for (let i = start; i < text.length; i += 1) {
    const char = text[i]
    if (quote) {
      if (char === '\\' && quote === '"') i += 1
      else if (char === quote) quote = null
    } else if (char === '"' || char === "'") quote = char
    else if (char === '(') depth += 1
    else if (char === ')') {
      depth -= 1
      if (depth === 0) return i
    }
  }
  throw new UnbalancedQuotes()
}

function tokenize(text, shell) {
  const isPosix = shell === 'Bash'
  const escapeChar = isPosix ? '\\' : '`'
  const commands = []
  const nested = []
  const heredocs = []
  let current = { words: [], redirects: [], heredoc: '' }
  let word = null
  let pending = null

  const endWord = () => {
    if (word === null) return
    if (pending === '<<') heredocs.push({ command: current, delimiter: word })
    else if (pending) current.redirects.push({ operator: pending, target: word })
    else current.words.push(word)
    pending = null
    word = null
  }
  const endCommand = () => {
    endWord()
    if (current.words.length > 0 || current.redirects.length > 0) commands.push(current)
    current = { words: [], redirects: [], heredoc: '' }
  }
  const readSubstitution = (start) => {
    const end = findClosingParen(text, start)
    nested.push(text.slice(start, end))
    return end
  }

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    const next = text[i + 1]

    if (!isPosix && char === '@' && (next === "'" || next === '"') && /[\r\n]/.test(text[i + 2])) {
      const end = text.indexOf(`\n${next}@`, i + 2)
      if (end === -1) throw new UnbalancedQuotes()
      word = (word ?? '') + text.slice(i + 2, end)
      i = end + 2
    } else if (char === escapeChar && next !== undefined) {
      if (next === '\r' && text[i + 2] === '\n') i += 2
      else if (next === '\n') i += 1
      else {
        word = (word ?? '') + next
        i += 1
      }
    } else if (char === "'") {
      const end = text.indexOf("'", i + 1)
      if (end === -1) throw new UnbalancedQuotes()
      word = (word ?? '') + text.slice(i + 1, end)
      i = end
    } else if (char === '"') {
      let value = ''
      let j = i + 1
      while (j < text.length && text[j] !== '"') {
        if (text[j] === escapeChar && j + 1 < text.length) {
          const escaped = text[j + 1]
          value += isPosix && !'"\\$`\n'.includes(escaped) ? `\\${escaped}` : escaped
          j += 2
        } else if (text[j] === '$' && text[j + 1] === '(') {
          const end = readSubstitution(j + 2)
          value += text.slice(j, end + 1)
          j = end + 1
        } else if (isPosix && text[j] === '`') {
          const end = text.indexOf('`', j + 1)
          if (end === -1) throw new UnbalancedQuotes()
          nested.push(text.slice(j + 1, end))
          value += text.slice(j, end + 1)
          j = end + 1
        } else {
          value += text[j]
          j += 1
        }
      }
      if (j >= text.length) throw new UnbalancedQuotes()
      word = (word ?? '') + value
      i = j
    } else if (char === '$' && next === '(') {
      const end = readSubstitution(i + 2)
      word = (word ?? '') + text.slice(i, end + 1)
      i = end
    } else if (isPosix && char === '`') {
      const end = text.indexOf('`', i + 1)
      if (end === -1) throw new UnbalancedQuotes()
      nested.push(text.slice(i + 1, end))
      word = (word ?? '') + text.slice(i, end + 1)
      i = end
    } else if (char === '#' && word === null) {
      while (i + 1 < text.length && text[i + 1] !== '\n') i += 1
    } else if (char === '\n') {
      endCommand()
      while (heredocs.length > 0) {
        const { command, delimiter } = heredocs.shift()
        const lines = text.slice(i + 1).split('\n')
        const last = lines.findIndex((line) => line.trim() === delimiter)
        const body = last === -1 ? lines : lines.slice(0, last)
        command.heredoc = body.join('\n')
        i += body.concat(last === -1 ? [] : [lines[last]]).join('\n').length + 1
      }
    } else if (char === '>' || char === '<') {
      if (word !== null && /^\d$/.test(word)) word = null
      endWord()
      const operator = /^(<<<|<<-?|>>|>\||>|<)/.exec(text.slice(i))[0]
      i += operator.length - 1
      const duplicated = /^&(\d|-)/.exec(text.slice(i + 1))
      if (duplicated) i += duplicated[0].length
      else if (operator.startsWith('<<') && operator !== '<<<') pending = '<<'
      else pending = operator
    } else if (char === ';' || char === '|' || char === '&' || char === '(' || char === ')') {
      endCommand()
    } else if (!isPosix && (char === '{' || char === '}') && !/[@$]\{?[\w:]*$/.test(word ?? '')) {
      endCommand()
    } else if (/\s/.test(char)) {
      endWord()
    } else {
      word = (word ?? '') + char
    }
  }
  endCommand()
  return { commands, nested }
}

function tokenizeRoughly(text) {
  const commands = text
    .split(/[;|&\n\r()]/)
    .map((segment) => ({
      words: segment
        .trim()
        .split(/\s+/)
        .map((word) => word.replace(/^["'`$]+|["'`]+$/g, ''))
        .filter(Boolean),
      redirects: [...segment.matchAll(/(>>?|<)\s*["']?([^\s"'<>]+)/g)].map(
        ([, operator, target]) => ({ operator, target }),
      ),
      heredoc: '',
    }))
    .filter(({ words }) => words.length > 0)
  return { commands, nested: [] }
}

function skipPrefixes(words) {
  let index = 0
  while (index < words.length) {
    const name = programName(words[index])
    if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(words[index]) || KEYWORDS.has(words[index])) index += 1
    else if (WRAPPERS.has(name)) {
      index += 1
      while (index < words.length && words[index].startsWith('-')) index += 1
      if (name === 'timeout') index += 1
    } else if (name === 'npx' || name === 'bunx') {
      index += 1
      while (index < words.length && words[index].startsWith('-')) index += 1
    } else if (
      (name === 'npm' || name === 'pnpm') &&
      ['exec', 'dlx', 'x'].includes(words[index + 1]?.toLowerCase())
    ) {
      index += 2
      while (index < words.length && words[index].startsWith('-')) index += 1
    } else break
  }
  return words.slice(index)
}

function findInnerScript(name, args, heredoc) {
  if (POSIX_SHELLS.has(name)) {
    const flag = args.findIndex((arg) => /^-[a-z]*c$/.test(arg))
    if (flag !== -1) return { text: args[flag + 1] ?? '', shell: 'Bash' }
    return heredoc ? { text: heredoc, shell: 'Bash' } : null
  }
  if (POWERSHELLS.has(name)) {
    const flag = args.findIndex((arg) => /^-(c|command)$/i.test(arg))
    if (flag !== -1) return { text: args.slice(flag + 1).join(' '), shell: 'PowerShell' }
    return args[0] && !args[0].startsWith('-')
      ? { text: args.join(' '), shell: 'PowerShell' }
      : null
  }
  if (name === 'cmd') {
    const flag = args.findIndex((arg) => /^\/{1,2}[ck]$/i.test(arg))
    return flag === -1 ? null : { text: args.slice(flag + 1).join(' '), shell: 'PowerShell' }
  }
  if (name === 'eval' || name === 'wsl') return { text: args.join(' '), shell: 'Bash' }
  if (name === 'iex' || name === 'invoke-expression') {
    return { text: args.join(' '), shell: 'PowerShell' }
  }
  return null
}

export function parseCommands(text, shell = 'Bash', depth = 0) {
  if (depth > MAX_DEPTH) return []
  let parsed
  try {
    parsed = tokenize(text, shell)
  } catch (error) {
    if (!(error instanceof UnbalancedQuotes)) throw error
    parsed = tokenizeRoughly(text)
  }

  const found = []
  for (const { words, redirects, heredoc } of parsed.commands) {
    const [program, ...args] = skipPrefixes(words)
    const name = programName(program)
    found.push({ name, args, redirects, heredoc })
    const inner = findInnerScript(name, args, heredoc)
    if (inner) found.push(...parseCommands(inner.text, inner.shell, depth + 1))
  }
  for (const inner of parsed.nested) found.push(...parseCommands(inner, shell, depth + 1))
  return found
}
