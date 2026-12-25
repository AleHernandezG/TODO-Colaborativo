import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import type { CommunityMember } from '@/features/community'

export function useMemberNames(members: CommunityMember[]) {
  const { t } = useTranslation()

  return useMemo(() => {
    const byId = new Map(members.map((member) => [member.id, member]))
    const isSelf = (memberId: string) => byId.get(memberId)?.isSelf ?? false
    const nameOf = (memberId: string) => byId.get(memberId)?.username ?? t('expenses.unknownMember')

    return {
      isSelf,
      nameOf,
      labelOf: (memberId: string) =>
        isSelf(memberId) ? t('expenses.selfName', { name: nameOf(memberId) }) : nameOf(memberId),
      noteOf: (memberId: string) => {
        const member = byId.get(memberId)
        if (member?.removedAt) {
          return t('expenses.removedMember')
        }
        return member?.isGuest ? t('expenses.guest') : undefined
      },
      paidBy: (memberId: string) =>
        isSelf(memberId)
          ? t('expenses.paidByYou')
          : t('expenses.paidBy', { name: nameOf(memberId) }),
      settlementText: ({
        fromMemberId,
        toMemberId,
      }: {
        fromMemberId: string
        toMemberId: string
      }) => {
        const names = { from: nameOf(fromMemberId), to: nameOf(toMemberId) }
        if (isSelf(fromMemberId)) {
          return t('expenses.settlementByYou', names)
        }
        return isSelf(toMemberId)
          ? t('expenses.settlementToYou', names)
          : t('expenses.settlementDone', names)
      },
    }
  }, [members, t])
}
