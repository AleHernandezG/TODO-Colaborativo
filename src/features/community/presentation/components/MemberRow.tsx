import { useTranslation } from 'react-i18next'

import { useLargeText } from '@/shared/hooks/use-large-text'
import { Avatar } from '@/shared/ui/Avatar'
import { Button } from '@/shared/ui/Button'
import { IconButton } from '@/shared/ui/IconButton'
import { ListRow } from '@/shared/ui/ListRow'

import type { CommunityMember } from '../../domain/community-repository'

type MemberRowProps = {
  member: CommunityMember
  viewing: boolean
  hasPin: boolean | null
  onOpenPin: () => void
  onOpenOptions: (() => void) | null
}

export function MemberRow({ member, viewing, hasPin, onOpenPin, onOpenOptions }: MemberRowProps) {
  const { t } = useTranslation()
  const largeText = useLargeText()
  const { username, isSelf, isAdmin, isGuest } = member
  const name = isSelf ? t('members.selfName', { name: username }) : username

  const role = t(isAdmin ? 'members.admin' : 'members.member')
  let detail = role
  if (isGuest) {
    detail = t('members.guest')
  } else if (isSelf && hasPin !== null) {
    detail = `${role} · ${t(hasPin ? 'members.hasPin' : 'members.noPin')}`
  } else if (viewing) {
    detail = isAdmin ? `${role} · ${t('members.viewing')}` : t('members.viewing')
  }

  let control = null
  if (isSelf) {
    control = (
      <Button
        label={t('members.yourPin')}
        onPress={onOpenPin}
        variant="secondary"
        size="sm"
        fullWidth={largeText}
        accessibilityHint={t('members.yourPinHint')}
      />
    )
  } else if (onOpenOptions) {
    control = (
      <IconButton
        icon="more"
        onPress={onOpenOptions}
        accessibilityLabel={t('members.optionsOf', { name: username })}
      />
    )
  }

  return (
    <ListRow
      title={name}
      subtitle={detail}
      leading={<Avatar name={username} />}
      trailing={control}
      stacked={isSelf && largeText}
      accessibilityLabel={`${name}, ${detail}`}
    />
  )
}
