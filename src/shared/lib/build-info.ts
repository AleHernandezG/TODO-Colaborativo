import Constants from 'expo-constants'
import * as Updates from 'expo-updates'

export type BuildOrigin = 'development' | 'embedded' | 'update' | 'emergency'

export type BuildInfo = {
  version: string
  updateId: string | null
  origin: BuildOrigin
  channel: string | null
  runtimeVersion: string | null
}

function buildOrigin(updateId: string | null): BuildOrigin {
  if (__DEV__) {
    return 'development'
  }
  if (Updates.isEmergencyLaunch) {
    return 'emergency'
  }
  return updateId ? 'update' : 'embedded'
}

export function buildInfo(): BuildInfo {
  const updateId = Updates.isEmbeddedLaunch ? null : (Updates.updateId?.slice(0, 8) ?? null)

  return {
    version: Constants.expoConfig?.version ?? '?',
    updateId,
    origin: buildOrigin(updateId),
    channel: Updates.channel || null,
    runtimeVersion: Updates.runtimeVersion || null,
  }
}
