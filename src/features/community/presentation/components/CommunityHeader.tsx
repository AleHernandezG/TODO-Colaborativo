import { useRouter } from 'expo-router'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { AppHeader } from '@/shared/ui/AppHeader'
import { IconButton } from '@/shared/ui/IconButton'

import type { Membership } from '../../domain/community'
import { CommunitySwitcher } from './CommunitySwitcher'

type CommunityHeaderProps = {
  active: Membership
  action?: ReactNode
}

export function CommunityHeader({ active, action }: CommunityHeaderProps) {
  const { t } = useTranslation()
  const router = useRouter()

  return (
    <AppHeader
      title={<CommunitySwitcher active={active} />}
      actions={
        <>
          <IconButton
            icon="group"
            onPress={() => router.push('/members')}
            accessibilityLabel={t('members.open')}
          />
          {action}
        </>
      }
    />
  )
}
