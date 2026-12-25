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
import type { CreateCommunityResult } from '../../domain/create-community'
import { communityNameMaxLength, usernameMaxLength } from '../../domain/names'
import { PinField } from '../components/PinField'
import { ShowDigitsToggle } from '../components/ShowDigitsToggle'
import { useCreateCommunity } from '../hooks/use-create-community'
import { useScrollToField } from '../hooks/use-scroll-to-field'

type CreateField = 'name' | 'username' | 'pin'

const rejections: Record<
  Exclude<CreateCommunityResult['status'], 'ok'>,
  { field: CreateField; message: string }
> = {
  invalid_name: { field: 'name', message: 'community.errors.invalidName' },
  invalid_username: { field: 'username', message: 'community.errors.invalidUsername' },
  invalid_pin: { field: 'pin', message: 'community.errors.invalidPin' },
}

type CreateRejectionStatus = keyof typeof rejections

export function CreateCommunityScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const goToTab = useGoToTab()
  const failureMessage = useFailureMessage()
  const { online } = useSyncStatus()
  const showSnackbar = useSnackbar()
  const mounted = useMountedRef()
  const { scrollRef, trackField, scrollToField } = useScrollToField<CreateField>()
  const usernameRef = useRef<TextInput>(null)
  const pinRef = useRef<TextInput>(null)
  const outcomeUnknown = useRef(false)

  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [pin, setPin] = useState('')
  const [showDigits, setShowDigits] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<CreateField, string>>>({})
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

  const showRejection = (status: CreateRejectionStatus) => {
    const { field, message } = rejections[status]
    setFieldErrors({ [field]: t(message) })
    scrollToField(field)
  }

  const showFailure = (cause: unknown) => {
    const unsure = t('community.create.unsure')
    const offline = outcomeUnknown.current ? unsure : t('community.create.offlineError')
    const failedOffline = describeFailure(cause).kind === 'offline'
    const certainlyNotSent = failedOffline && !outcomeUnknown.current
    if (!failedOffline) {
      outcomeUnknown.current = true
    }
    const noAnswer = t(
      mounted.current ? 'community.create.noAnswer' : 'community.create.noAnswerAway',
    )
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

  const { create, isPending } = useCreateCommunity({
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

  const clearError = (field: CreateField) => {
    setFieldErrors((current) => ({ ...current, [field]: undefined }))
    setSubmitError(null)
  }

  const submit = () => {
    if (isPending) {
      return
    }
    Keyboard.dismiss()
    setFieldErrors({})
    setSubmitError(null)

    create({ name, username, pin })
  }

  return (
    <SafeAreaView className="flex-1 bg-background dark:bg-background-dark">
      <ScreenHeader
        title={t('community.create.title')}
        onBack={goBack}
        backLabel={t('members.back')}
      />
      <StatusStrip
        status={online ? 'ok' : 'offline'}
        code={null}
        offlineLabel={t('community.create.offlineStrip')}
      />

      <ScrollView ref={scrollRef} className="flex-1" keyboardShouldPersistTaps="handled">
        <View className="gap-4 p-4">
          <View onLayout={trackField('name')}>
            <Input
              testID="create-community-name"
              label={t('community.create.nameLabel')}
              value={name}
              onChangeText={(value) => {
                setName(value)
                clearError('name')
              }}
              error={fieldErrors.name}
              maxLength={communityNameMaxLength}
              autoCapitalize="sentences"
              returnKeyType="next"
              onSubmitEditing={() => usernameRef.current?.focus()}
            />
          </View>

          <View onLayout={trackField('username')}>
            <Input
              ref={usernameRef}
              testID="create-community-username"
              label={t('community.usernameLabel')}
              value={username}
              onChangeText={(value) => {
                setUsername(value)
                clearError('username')
              }}
              error={fieldErrors.username}
              help={t('community.create.usernameHelp')}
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
              testID="create-community-pin"
              label={t('community.pinLabel')}
              value={pin}
              onChangeText={(value) => {
                setPin(value)
                clearError('pin')
              }}
              showDigits={showDigits}
              error={fieldErrors.pin}
              help={t('community.create.pinHelp')}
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
          label={t('community.create.submit')}
          onPress={submit}
          loading={isPending}
          loadingLabel={t(waitingLong ? 'members.pin.waiting' : 'community.create.sending')}
          accessibilityHint={t('community.create.submitHint')}
        />
      </ActionBar>
    </SafeAreaView>
  )
}
