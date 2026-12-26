import type { Membership } from './community'

export type LostCommunity = {
  communityName: string
  joinCode: string
  username: string
  lostAt: number
}

const lostCommunityMaxAgeMs = 30 * 24 * 60 * 60 * 1000

export function lostCommunityFrom(
  { community, username }: Membership,
  lostAt: number,
): LostCommunity {
  return { communityName: community.name, joinCode: community.joinCode, username, lostAt }
}

export function recoverableCommunity(lost: LostCommunity | null, now: number) {
  return lost !== null && now - lost.lostAt <= lostCommunityMaxAgeMs ? lost : null
}
