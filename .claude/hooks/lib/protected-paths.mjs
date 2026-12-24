import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, relative, resolve } from 'node:path'

export const projectDir = resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd())

function isTrackedByGit(projectPath) {
  try {
    execFileSync('git', ['ls-files', '--error-unmatch', projectPath], {
      cwd: projectDir,
      stdio: 'ignore',
    })
    return true
  } catch {
    return false
  }
}

export function isEnvFile(projectPath) {
  return /^\.env([.*?][^/]*)?$/.test(projectPath) && projectPath !== '.env.example'
}

const PROTECTED_AREAS = [
  {
    matches: isEnvFile,
    reason:
      'Los ficheros .env guardan las claves y la sesión no los lee ni los escribe. ' +
      'Si falta una variable, añade su nombre a .env.example y pídele el valor a Alejandro. ' +
      'Un script que las necesite se lanza con `node --env-file=.env`.',
  },
  {
    matches: (path) => path === 'src/shared/lib/db.types.ts',
    reason:
      'db.types.ts lo genera la CLI de Supabase. Cambia el esquema con una migración y regenera desde Git Bash con ' +
      '`npx supabase gen types typescript --remote > src/shared/lib/db.types.ts` (ver la skill supabase-data).',
  },
  {
    matches: (path) => /^supabase\/migrations\/[^/]+\.sql$/.test(path) && isTrackedByGit(path),
    reason:
      'Esta migración ya está en git y puede estar aplicada en alguna base. No se edita: escribe una migración nueva ' +
      'encima con la skill supabase-data y pásala por migration-reviewer.',
  },
]

export function toProjectPath(filePath, cwd = projectDir) {
  const native =
    process.platform === 'win32' ? filePath.replace(/^\/([a-z])(?=\/)/i, '$1:') : filePath
  const absolute = isAbsolute(native) ? native : resolve(cwd, native)
  return relative(projectDir, absolute).replaceAll('\\', '/')
}

export function isAcceptedAdr(projectPath) {
  if (!/^docs\/adr\/ADR-\d{4}-[^/]+\.md$/.test(projectPath)) return false
  const absolutePath = resolve(projectDir, projectPath)
  if (!existsSync(absolutePath)) return false
  return /^\s*[-*]?\s*\**Estado\**\s*:?\s*\**\s*:?\s*\**Aceptado\b/im.test(
    readFileSync(absolutePath, 'utf8'),
  )
}

export function findProtectedArea(projectPath) {
  return PROTECTED_AREAS.find(({ matches }) => matches(projectPath)) ?? null
}
