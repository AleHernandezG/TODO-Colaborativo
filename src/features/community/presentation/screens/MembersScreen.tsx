import { Redirect, useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FlatList, RefreshControl, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { usePullToRefresh } from '@/shared/hooks/use-pull-to-refresh'
import { useReads } from '@/shared/hooks/use-reads'
import { useReadsConnection } from '@/shared/hooks/use-reads-connection'
import { useSyncStatus } from '@/shared/hooks/use-sync-status'
import { Button } from '@/shared/ui/Button'
import { ReadsError, ReadsGate } from '@/shared/ui/ReadsGate'
import { ScreenHeader } from '@/shared/ui/ScreenHeader'
import { StatusStrip } from '@/shared/ui/StatusStrip'

import type { Membership } from '../../domain/community'
import type { CommunityMember } from '../../domain/community-repository'
import { AddGuestDialog } from '../components/AddGuestDialog'
import { ConfirmRemoveMemberDialog } from '../components/ConfirmRemoveMemberDialog'
import { JoinCodeCard } from '../components/JoinCodeCard'
import { MemberOptionsDialog } from '../components/MemberOptionsDialog'
import { MemberRow } from '../components/MemberRow'
import { ResetMemberPinDialog } from '../components/ResetMemberPinDialog'
import { useCommunityMembers } from '../hooks/use-community-members'
import { useJoinCode } from '../hooks/use-join-code'
import { useMyPinState } from '../hooks/use-my-pin-state'
import { useActiveCommunityStore } from '../stores/active-community-store'
import { useIssuedPinStore } from '../stores/issued-pin-store'
import { useMembersChannelStatus } from '../stores/members-channel-store'
import { useOthersViewing } from '../stores/viewers-store'

type OpenDialog =
  | { kind: 'rotate' }
  | { kind: 'guest' }
  | { kind: 'options' | 'reset' | 'remove'; member: CommunityMember }

export function MembersScreen() {
  const membership = useActiveCommunityStore((state) => state.membership)

  if (!membership) {
    return <Redirect href="/" />
  }

  return <MembersContent key={membership.community.id} membership={membership} />
}

function MembersContent({ membership }: { membership: Membership }) {
  const { community, username } = membership
  const communityId = community.id
  const { t } = useTranslation()
  const router = useRouter()
  const { online } = useSyncStatus()
  const membersQuery = useCommunityMembers(communityId)
  const joinCodeQuery = useJoinCode(communityId)
  const pinStateQuery = useMyPinState(communityId)
  const reads = useReads([membersQuery])
  const connection = useReadsConnection(useMembersChannelStatus(communityId), reads)
  const viewers = useOthersViewing(communityId, username)
  const pull = usePullToRefresh(
    () => Promise.all([reads.refetch(), joinCodeQuery.refetch(), pinStateQuery.refetch()]),
    reads.isFetching || joinCodeQuery.isFetching,
  )
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  const pinIssued = useIssuedPinStore((state) => state.issued?.communityId === communityId)
  const closeDialog = () => setDialog(null)

  const members = useMemo(
    () =>
      [...(membersQuery.data ?? [])].sort(
        (first, second) => Number(second.isSelf) - Number(first.isSelf),
      ),
    [membersQuery.data],
  )
  const viewer = members.find((member) => member.isSelf)
  const isAdmin = Boolean(viewer?.isAdmin)
  const hasPin = pinStateQuery.data === undefined ? null : pinStateQuery.data !== 'none'

  return (
    <SafeAreaView
      importantForAccessibility={dialog || pinIssued ? 'no-hide-descendants' : 'auto'}
      className="flex-1 bg-background dark:bg-background-dark"
    >
      <ScreenHeader
        title={t('members.title')}
        backLabel={t('members.back')}
        onBack={() => router.back()}
      />
      <StatusStrip
        status={connection.status}
        code={connection.code}
        offlineLabel={t('members.offline')}
      />

      <FlatList
        data={members}
        keyExtractor={(member) => member.id}
        contentContainerClassName="grow pb-6"
        refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} />}
        ListHeaderComponent={
          <>
            <View className="p-4">
              <JoinCodeCard
                communityId={communityId}
                communityName={community.name}
                confirmingRotation={dialog?.kind === 'rotate'}
                onConfirmingRotationChange={(confirming) =>
                  setDialog(confirming ? { kind: 'rotate' } : null)
                }
              />
            </View>
            {connection.staleError ? (
              <ReadsError
                error={connection.staleError}
                message={t('members.loadError')}
                reads={reads}
              />
            ) : null}
          </>
        }
        ListEmptyComponent={
          <ReadsGate
            reads={reads}
            loading={t('members.loading')}
            failed={t('members.loadError')}
            offline={t('members.noCached')}
          >
            {null}
          </ReadsGate>
        }
        renderItem={({ item }) => (
          <MemberRow
            member={item}
            viewing={online && viewers.includes(item.username)}
            hasPin={hasPin}
            onOpenPin={() => router.push('/members/pin')}
            onOpenOptions={isAdmin ? () => setDialog({ kind: 'options', member: item }) : null}
          />
        )}
        ListFooterComponent={
          isAdmin ? (
            <View className="p-4">
              <Button
                label={t('members.addGuest')}
                icon="personAdd"
                variant="text"
                onPress={() => setDialog({ kind: 'guest' })}
                accessibilityHint={t('members.addGuestHint')}
              />
            </View>
          ) : null
        }
      />

      {dialog?.kind === 'guest' ? (
        <AddGuestDialog communityId={communityId} onDismiss={closeDialog} />
      ) : null}

      {dialog?.kind === 'options' ? (
        <MemberOptionsDialog
          communityId={communityId}
          viewer={viewer}
          member={dialog.member}
          onResetPin={() => setDialog({ kind: 'reset', member: dialog.member })}
          onRemove={() => setDialog({ kind: 'remove', member: dialog.member })}
          onDismiss={closeDialog}
        />
      ) : null}

      {dialog?.kind === 'remove' ? (
        <ConfirmRemoveMemberDialog
          communityId={communityId}
          member={dialog.member}
          onDismiss={closeDialog}
        />
      ) : null}

      <ResetMemberPinDialog
        communityId={communityId}
        viewer={viewer}
        target={dialog?.kind === 'reset' ? dialog.member : null}
        onDismiss={closeDialog}
      />
    </SafeAreaView>
  )
}
