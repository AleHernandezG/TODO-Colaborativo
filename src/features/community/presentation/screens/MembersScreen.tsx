import { Redirect, useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useErrorSnackbar } from '@/shared/hooks/use-error-snackbar'
import { useFailureMessage } from '@/shared/hooks/use-failure-message'
import { useSnackbar } from '@/shared/hooks/use-snackbar'
import { Button } from '@/shared/ui/Button'
import { minTouchTarget } from '@/theme'

import type { CommunityMember } from '../../domain/community-repository'
import { canResetPin, canToggleAdmin } from '../../domain/member-actions'
import { AddGuestDialog } from '../components/AddGuestDialog'
import { ConfirmRemoveMemberDialog } from '../components/ConfirmRemoveMemberDialog'
import { JoinCodeCard } from '../components/JoinCodeCard'
import { ResetMemberPinDialog } from '../components/ResetMemberPinDialog'
import { useCommunityMembers } from '../hooks/use-community-members'
import { useJoinCode } from '../hooks/use-join-code'
import { useSetMemberAdmin } from '../hooks/use-set-member-admin'
import { useActiveCommunityStore } from '../stores/active-community-store'

export function MembersScreen() {
  const membership = useActiveCommunityStore((state) => state.membership)

  if (!membership) {
    return <Redirect href="/" />
  }

  return (
    <MembersContent
      communityId={membership.community.id}
      communityName={membership.community.name}
    />
  )
}

function MembersContent({
  communityId,
  communityName,
}: {
  communityId: string
  communityName: string
}) {
  const { t } = useTranslation()
  const router = useRouter()
  const showSnackbar = useSnackbar()
  const showError = useErrorSnackbar()

  const failureMessage = useFailureMessage()
  const {
    data: members = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useCommunityMembers(communityId)
  const { refetch: refetchJoinCode } = useJoinCode(communityId)
  const loadErrorMessage = useMemo(
    () => (isError ? failureMessage(error, t('members.loadError')) : ''),
    [isError, error, failureMessage, t],
  )
  const setMemberAdmin = useSetMemberAdmin(communityId)

  const [addGuestVisible, setAddGuestVisible] = useState(false)
  const [memberToRemove, setMemberToRemove] = useState<CommunityMember | null>(null)
  const [memberToReset, setMemberToReset] = useState<CommunityMember | null>(null)

  const currentMember = members.find((m) => m.isSelf)
  const currentUserIsAdmin = Boolean(currentMember?.isAdmin)

  const refreshAll = () => {
    void refetch()
    void refetchJoinCode()
  }

  const handleToggleAdmin = (target: CommunityMember) => {
    const nextAdmin = !target.isAdmin
    setMemberAdmin.mutate(
      { memberId: target.id, isAdmin: nextAdmin },
      {
        onSuccess: () => {
          showSnackbar(
            nextAdmin
              ? t('members.makeAdmin') + ': ' + target.username
              : t('members.removeAdmin') + ': ' + target.username,
          )
        },
        onError: (cause) => {
          showError(cause, t('members.errors.roleFailed'))
        },
      },
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-background-dark">
      {/* Header */}
      <View className="flex-row items-center justify-between border-b border-line px-2 py-2 dark:border-line-dark">
        <View className="flex-row items-center gap-1 flex-1">
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel={t('members.back')}
            style={{ minWidth: minTouchTarget, minHeight: minTouchTarget }}
            className="items-center justify-center rounded-md active:opacity-70"
          >
            <Text className="text-2xl text-primary dark:text-primary-dark">←</Text>
          </Pressable>

          <View className="flex-1">
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              className="text-xl font-bold text-content dark:text-content-dark"
            >
              {t('members.title')}
            </Text>
            <Text numberOfLines={1} className="text-xs text-muted dark:text-muted-dark">
              {communityName}
            </Text>
          </View>
        </View>

        {currentUserIsAdmin ? (
          <Button
            label={t('members.addGuest')}
            onPress={() => setAddGuestVisible(true)}
            variant="secondary"
            size="sm"
            fullWidth={false}
            accessibilityHint={t('members.addGuestHint')}
          />
        ) : null}
      </View>

      {/* Lista de miembros */}
      <FlatList
        data={members}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        refreshControl={
          <RefreshControl refreshing={isFetching && !isLoading} onRefresh={refreshAll} />
        }
        ListHeaderComponent={
          <JoinCodeCard communityId={communityId} communityName={communityName} />
        }
        ListEmptyComponent={
          loadErrorMessage ? (
            <View className="items-center gap-3 py-12">
              <Text
                accessibilityLiveRegion="polite"
                className="text-center text-base text-danger dark:text-danger-dark"
              >
                {loadErrorMessage}
              </Text>
              <Button
                label={t('common.retry')}
                onPress={() => void refetch()}
                variant="secondary"
                fullWidth={false}
              />
            </View>
          ) : (
            <View className="items-center py-12">
              <Text className="text-base text-muted dark:text-muted-dark">
                {isLoading ? t('members.loading') : t('members.empty')}
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          const initial = item.username.charAt(0).toUpperCase()

          return (
            <View className="gap-2 rounded-lg border border-line bg-surface p-3 dark:border-line-dark dark:bg-surface-dark">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-3 flex-1 mr-2">
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-primary/10 dark:bg-primary-dark/20">
                    <Text className="text-base font-bold text-primary dark:text-primary-dark">
                      {initial}
                    </Text>
                  </View>

                  <View className="flex-1 gap-1">
                    <Text className="text-base font-semibold text-content dark:text-content-dark">
                      {item.username}
                    </Text>

                    {/* Badges / Chips */}
                    <View className="flex-row flex-wrap gap-1">
                      {item.isSelf ? (
                        <View className="rounded-full bg-primary/15 px-2 py-0.5 dark:bg-primary-dark/25">
                          <Text className="text-xs font-semibold text-primary dark:text-primary-dark">
                            {t('members.badgeYou')}
                          </Text>
                        </View>
                      ) : null}

                      {item.isAdmin ? (
                        <View className="rounded-full bg-accent/15 px-2 py-0.5 dark:bg-accent-dark/25">
                          <Text className="text-xs font-semibold text-accent dark:text-accent-dark">
                            {t('members.badgeAdmin')}
                          </Text>
                        </View>
                      ) : null}

                      {item.isGuest ? (
                        <View className="rounded-full bg-amber-500/15 px-2 py-0.5 dark:bg-amber-400/25">
                          <Text className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                            {t('members.badgeGuest')}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </View>

                {item.isSelf ? (
                  <Button
                    label={t('members.yourPin')}
                    onPress={() => router.push('/members/pin')}
                    variant="secondary"
                    size="sm"
                    fullWidth={false}
                    accessibilityHint={t('members.yourPinHint')}
                  />
                ) : null}

                {currentUserIsAdmin && !item.isSelf ? (
                  <View className="flex-row items-center gap-2">
                    {canToggleAdmin(currentMember, item) ? (
                      <Button
                        label={item.isAdmin ? t('members.removeAdmin') : t('members.makeAdmin')}
                        onPress={() => handleToggleAdmin(item)}
                        variant="secondary"
                        size="sm"
                        fullWidth={false}
                        disabled={setMemberAdmin.isPending}
                      />
                    ) : null}

                    <Pressable
                      onPress={() => setMemberToRemove(item)}
                      accessibilityRole="button"
                      accessibilityLabel={`${t('members.removeMember')} ${item.username}`}
                      style={{ minWidth: minTouchTarget, minHeight: minTouchTarget }}
                      className="items-center justify-center rounded-md px-2 active:opacity-70"
                    >
                      <Text className="text-base font-semibold text-danger dark:text-danger-dark">
                        ✕
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>

              {canResetPin(currentMember, item) ? (
                <View className="flex-row">
                  <Button
                    label={t('members.resetPin')}
                    onPress={() => setMemberToReset(item)}
                    variant="secondary"
                    size="sm"
                    fullWidth={false}
                    accessibilityLabel={t('members.resetPinOf', { name: item.username })}
                  />
                </View>
              ) : null}
            </View>
          )
        }}
      />

      {/* Diálogos */}
      <AddGuestDialog
        communityId={communityId}
        visible={addGuestVisible}
        onDismiss={() => setAddGuestVisible(false)}
      />

      <ConfirmRemoveMemberDialog
        communityId={communityId}
        member={memberToRemove}
        onDismiss={() => setMemberToRemove(null)}
      />

      <ResetMemberPinDialog
        communityId={communityId}
        viewer={currentMember}
        target={memberToReset}
        onDismiss={() => setMemberToReset(null)}
      />
    </SafeAreaView>
  )
}
