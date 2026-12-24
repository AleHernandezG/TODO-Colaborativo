export type UsageLevel = 'ok' | 'watch' | 'alert' | 'unknown'

export type UsageLine = {
  name: string
  used: number | null
  limit: number
  unit: string
}

const UNIT_IN_MB: Record<string, number> = {
  bytes: 1 / (1024 * 1024),
  kb: 1 / 1024,
  mb: 1,
  gb: 1024,
}

const WATCH_FROM = 0.5
const ALERT_FROM = 0.8

export function parseSizeToMegabytes(size: string): number | null {
  const match = /^([\d.]+)\s*(bytes|kb|mb|gb)$/i.exec(size.trim())
  return match ? Number(match[1]) * UNIT_IN_MB[match[2].toLowerCase()] : null
}

export function parseDatabaseSize(output: string): number | null {
  const fromJson = /"database_size"\s*:\s*"([^"]+)"/i.exec(output)
  if (fromJson) return parseSizeToMegabytes(fromJson[1])

  const rows = output
    .split(/\r?\n/)
    .filter((line) => line.includes('|'))
    .map((line) => line.split('|').map((cell) => cell.trim()))
  const header = rows.findIndex((cells) => cells.includes('Database Size'))
  if (header === -1) return null
  const column = rows[header].indexOf('Database Size')
  const sizes = rows.slice(header + 1).map((cells) => parseSizeToMegabytes(cells[column] ?? ''))
  return sizes.find((size) => size !== null) ?? null
}

export function countBuildsInMonth(builds: { createdAt: string }[], now: Date): number {
  const month = now.toISOString().slice(0, 7)
  return builds.filter(({ createdAt }) => createdAt.startsWith(month)).length
}

export function usageLevel({ used, limit }: Pick<UsageLine, 'used' | 'limit'>): UsageLevel {
  if (used === null) return 'unknown'
  const share = used / limit
  if (share >= ALERT_FROM) return 'alert'
  return share >= WATCH_FROM ? 'watch' : 'ok'
}

const LEVEL_LABEL: Record<UsageLevel, string> = {
  ok: 'bien',
  watch: 'OJO, pasa del 50 %',
  alert: 'AVISO, pasa del 80 %',
  unknown: 'no se pudo medir',
}

export function formatUsageLine(line: UsageLine): string {
  const amount = (value: number) => (value < 10 ? value.toFixed(1) : value.toFixed(0))
  const label = LEVEL_LABEL[usageLevel(line)]
  if (line.used === null) return `${line.name.padEnd(28)} ${label}`
  const isCount = Number.isInteger(line.used)
  const used = isCount ? String(line.used) : amount(line.used)
  const percent = ((line.used / line.limit) * 100).toFixed(1)
  return `${line.name.padEnd(28)} ${`${used} de ${line.limit} ${line.unit}`.padEnd(26)} ${percent.padStart(5)} %  ${label}`
}
