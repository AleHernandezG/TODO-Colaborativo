import { readFileSync } from 'node:fs'

export function readPayload() {
  try {
    return JSON.parse(readFileSync(0, 'utf8'))
  } catch {
    return null
  }
}

export function isTerminal(payload) {
  return payload?.tool_name === 'Bash' || payload?.tool_name === 'PowerShell'
}

export function decide(permissionDecision, permissionDecisionReason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision,
        permissionDecisionReason,
      },
    }),
  )
}
