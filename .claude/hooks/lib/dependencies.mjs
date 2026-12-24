const INSTALL_VERBS = {
  npm: new Set(['install', 'i', 'in', 'add']),
  pnpm: new Set(['install', 'i', 'add']),
  yarn: new Set(['add']),
  bun: new Set(['install', 'i', 'add']),
  expo: new Set(['install']),
}
const OPTIONS_WITH_VALUE = new Set(['--prefix', '--workspace', '-w', '--registry', '--tag', '-C'])
const ALLOWED_LICENSES = /^(MIT|MIT-0|Apache-2\.0|0BSD|BSD-[23]-Clause|Unlicense|CC0-1\.0)$/
const MIN_AGE_DAYS = 14
const STALE_DAYS = 730
const MIN_WEEKLY_DOWNLOADS = 1000
const DAY = 24 * 60 * 60 * 1000

export function findDependencyChanges({ name, args }) {
  const none = { packages: [], bulk: null }
  if (args.includes('--dry-run')) return none
  const verbIndex = args.findIndex((arg) => !arg.startsWith('-'))
  const verb = args[verbIndex]?.toLowerCase()
  if (name === 'npm' && ['update', 'up', 'upgrade'].includes(verb)) {
    return { packages: [], bulk: 'npm update' }
  }
  if (name === 'npm' && verb === 'audit' && args.includes('fix')) {
    return { packages: [], bulk: 'npm audit fix' }
  }
  if (!Object.hasOwn(INSTALL_VERBS, name) || !INSTALL_VERBS[name].has(verb)) return none
  if (name === 'expo' && args.includes('--check')) return none
  if (name === 'expo' && args.includes('--fix')) {
    return { packages: [], bulk: 'npx expo install --fix' }
  }

  const packages = []
  for (let i = verbIndex + 1; i < args.length; i += 1) {
    if (OPTIONS_WITH_VALUE.has(args[i])) i += 1
    else if (!args[i].startsWith('-')) packages.push(args[i])
  }
  return { packages, bulk: null }
}

export function parseSpec(spec) {
  const isOutsideRegistry =
    /^(git\+|git:|https?:|file:|link:|github:|gitlab:|\.|\/|[A-Za-z]:[\\/])/.test(spec) ||
    /^[^@][^@]*\//.test(spec)
  if (isOutsideRegistry) return { spec, name: null, range: '' }
  const at = spec.lastIndexOf('@')
  return at > 0
    ? { spec, name: spec.slice(0, at), range: spec.slice(at + 1) }
    : { spec, name: spec, range: '' }
}

function daysSince(date, now) {
  return date ? Math.floor((now - new Date(date).getTime()) / DAY) : null
}

export function assessPackage({ name, range }, packument, weeklyDownloads, now) {
  const tags = packument['dist-tags'] ?? {}
  const version = packument.versions?.[range] ? range : (tags[range] ?? tags.latest)
  const manifest = packument.versions?.[version] ?? {}
  const license = manifest.license?.type ?? manifest.license ?? null
  const age = daysSince(packument.time?.[version], now)
  const lastChange = daysSince(packument.time?.modified, now)

  const warnings = []
  if (age !== null && age < MIN_AGE_DAYS) warnings.push(`publicada hace solo ${age} días`)
  if (lastChange !== null && lastChange > STALE_DAYS) warnings.push('más de dos años sin cambios')
  if (manifest.deprecated) warnings.push('marcada como obsoleta por su autor')
  if (!license) warnings.push('sin licencia declarada')
  else if (!ALLOWED_LICENSES.test(license)) {
    warnings.push(`licencia ${license}, fuera de la lista de la regla 3`)
  }
  if (weeklyDownloads !== null && weeklyDownloads < MIN_WEEKLY_DOWNLOADS) {
    warnings.push(`solo ${weeklyDownloads} descargas por semana`)
  }
  if (/^(expo-|react-native-|@react-native|@expo\/|@sentry\/react-native)/.test(name)) {
    warnings.push('puede llevar código nativo: `version` nueva en app.json y build nuevo')
  }

  const summary = [
    `${name}@${version}`,
    license ?? 'sin licencia',
    age === null ? 'fecha desconocida' : `publicada hace ${age} días`,
    weeklyDownloads === null ? 'descargas desconocidas' : `${weeklyDownloads} descargas/semana`,
  ].join(' · ')
  return { summary, warnings }
}
