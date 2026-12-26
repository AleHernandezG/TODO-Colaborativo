import { useRouter } from 'expo-router'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Keyboard, ScrollView, Text, type TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { useFailureMessage } from '@/shared/hooks/use-failure-message'
import { useGoToTab } from '@/shared/hooks/use-go-to-tab'
import { useMountedRef } from '@/shared/hooks/use-mounted-ref'
import { useSlowPending } from '@/shared/hooks/use-slow-pending'
import { useSnackbar } from '@/shared/hooks/use-snackbar'
import { useSyncStatus } from '@/shared/hooks/use-sync-status'
import { describeFailure } from '@/shared/lib/errors'
import { ActionBar } from '@/shared/ui/ActionBar'
import { Button } from '@/shared/ui/Button'
import { Input } from '@/shared/ui/Input'
import { ScreenHeader } from '@/shared/ui/ScreenHeader'
import { StatusStrip } from '@/shared/ui/StatusStrip'

import type { Membership } from '../../domain/community'
import { readJoinCode } from '../../domain/join-code'
import {
  type JoinField,
  joinRejection,
  type JoinRejectionStatus,
} from '../../domain/join-rejection'
import { usernameMaxLength } from '../../domain/names'
import { PinField } from '../components/PinField'
import { ShowDigitsToggle } from '../components/ShowDigitsToggle'
import { useJoinCommunity } from '../hooks/use-join-community'
import { useScrollToField } from '../hooks/use-scroll-to-field'

type JoinCommunityScreenProps = {
  prefill?: { joinCode: string; username: string }
}

export function JoinCommunityScreen({ prefill }: JoinCommunityScreenProps) {
  const { t } = useTranslation()
  const router = useRouter()
  const goToTab = useGoToTab()
  const failureMessage = useFailureMessage()
  const { online } = useSyncStatus()
  const showSnackbar = useSnackbar()
  const mounted = useMountedRef()
  const { scrollRef, trackField, scrollToField } = useScrollToField<JoinField>()
  const usernameRef = useRef<TextInput>(null)
  const pinRef = useRef<TextInput>(null)
  const outcomeUnknown = useRef(false)

  const [joinCode, setJoinCode] = useState(prefill?.joinCode ?? '')
  const [username, setUsername] = useState(prefill?.username ?? '')
  const [pin, setPin] = useState('')
  const [showDigits, setShowDigits] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<JoinField, string>>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [notSentOffline, setNotSentOffline] = useState(false)
  const [wasOnline, setWasOnline] = useState(online)

  if (online !== wasOnline) {
    setWasOnline(online)
    if (online && notSentOffline) {
      setSubmitError(null)
    }
  }

  const showEntered = ({ community }: Membership) => {
    if (mounted.current) {
      goToTab('/list')
      return
    }
    showSnackbar(t('lists.switched', { name: community.name }))
  }

  const showRejection = (status: JoinRejectionStatus, sentCode: string) => {
    const { field, message, code } = joinRejection(status, sentCode)
    const text = t(`community.errors.${message}`)
    if (code) {
      outcomeUnknown.current = false
    }
    const reason = code ? t('errors.withCode', { message: text, code }) : text
    if (mounted.current) {
      setFieldErrors({ [field]: reason })
      scrollToField(field)
      return
    }
    showSnackbar(t('community.join.rejectedAway', { reason }))
  }

  const showFailure = (cause: unknown) => {
    const unsure = t('community.join.unsure')
    const offline = outcomeUnknown.current ? unsure : t('community.join.offlineError')
    const failedOffline = describeFailure(cause).kind === 'offline'
    const certainlyNotSent = failedOffline && !outcomeUnknown.current
    if (!failedOffline) {
      outcomeUnknown.current = true
    }
    const noAnswer = mounted.current ? t('community.join.noAnswer') : unsure
    const message = failureMessage(cause, unsure, {
      offline,
      timeout: noAnswer,
      unreachable: noAnswer,
    })
    if (mounted.current) {
      setSubmitError(message)
      setNotSentOffline(certainlyNotSent)
      return
    }
    showSnackbar(message)
  }

  const { join, isPending } = useJoinCommunity({
    onEntered: showEntered,
    onRejected: showRejection,
    onFailure: showFailure,
  })
  const waitingLong = useSlowPending(isPending)

  const goBack = () => {
    if (router.canGoBack()) {
      router.back()
      return
    }
    router.replace('/')
  }

  const clearError = (field: JoinField) => {
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
    setSubmitError(null)
  }

  const changeJoinCode = (raw: string) => {
    const { code, hasLookalike } = readJoinCode(raw)
    setJoinCode(code)
    setSubmitError(null)
    setFieldErrors((current) => ({
      ...current,
      joinCode: hasLookalike ? t('community.errors.lookalike') : undefined,
    }))
  }

  const submit = () => {
    if (isPending) {
      return
    }
    Keyboard.dismiss()
    setFieldErrors({})
    setSubmitError(null)

    join({ joinCode, username, pin })
  }

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-background-dark">
      <ScreenHeader
        title={t('community.join.title')}
        onBack={goBack}
        backLabel={t('members.back')}
      />
      <StatusStrip
        status={online ? 'ok' : 'offline'}
        code={null}
        offlineLabel={t('community.join.offlineStrip')}
      />

      <ScrollView ref={scrollRef} className="flex-1" keyboardShouldPersistTaps="handled">
        <View className="gap-4 p-4">
          <View onLayout={trackField('joinCode')}>
            <Input
              testID="join-community-code"
              label={t('community.join.codeLabel')}
              placeholder={t('community.join.codePlaceholder')}
              value={joinCode}
              onChangeText={changeJoinCode}
              error={fieldErrors.joinCode}
              help={t('community.join.codeHelp')}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="next"
              onSubmitEditing={() => usernameRef.current?.focus()}
            />
          </View>

          <View onLayout={trackField('username')}>
            <Input
              ref={usernameRef}
              testID="join-community-username"
              label={t('community.usernameLabel')}
              value={username}
              onChangeText={(value) => {
                setUsername(value)
                clearError('username')
              }}
              error={fieldErrors.username}
              maxLength={usernameMaxLength}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="next"
              onSubmitEditing={() => pinRef.current?.focus()}
            />
          </View>

          <View onLayout={trackField('pin')}>
            <PinField
              ref={pinRef}
              testID="join-community-pin"
              label={t('community.pinLabel')}
              placeholder={t('community.join.pinPlaceholder')}
              value={pin}
              onChangeText={(value) => {
                setPin(value)
                clearError('pin')
              }}
              showDigits={showDigits}
              error={fieldErrors.pin}
              help={t('community.join.pinHelp')}
              onSubmitEditing={submit}
            />
          </View>

          <ShowDigitsToggle shown={showDigits} onToggle={() => setShowDigits((shown) => !shown)} />
        </View>
      </ScrollView>

      <ActionBar>
        {submitError ? (
          <Text
            accessibilityLiveRegion="polite"
            className="text-base text-danger dark:text-danger-dark"
          >
            {submitError}
          </Text>
        ) : null}
        <Button
          label={t('community.join.submit')}
          onPress={submit}
          loading={isPending}
          loadingLabel={t(waitingLong ? 'members.pin.waiting' : 'community.join.sending')}
          accessibilityHint={t('community.join.submitHint')}
        />
      </ActionBar>
    </SafeAreaView>
  )
}
