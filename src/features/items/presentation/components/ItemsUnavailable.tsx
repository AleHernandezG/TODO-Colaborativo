import { type ReactNode, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useFailureMessage } from '@/shared/hooks/use-failure-message'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ErrorState } from '@/shared/ui/ErrorState'
import { LoadingState } from '@/shared/ui/LoadingState'

type ItemsLoadErrorProps = {
  error: unknown
  retrying: boolean
  onRetry: () => void
}

export function ItemsLoadError({ error, retrying, onRetry }: ItemsLoadErrorProps) {
  const { t } = useTranslation()
  const failureMessage = useFailureMessage()
  const message = useMemo(
    () => failureMessage(error, t('items.loadError')),
    [error, failureMessage, t],
  )

  return (
    <ErrorState
      message={message}
      retryLabel={t('common.retry')}
      onRetry={onRetry}
      retrying={retrying}
    />
  )
}

type ItemsUnavailableProps = {
  hasData: boolean
  isFetching: boolean
  isLoading: boolean
  isPaused: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  children: ReactNode
}

export function ItemsUnavailable({
  hasData,
  isFetching,
  isLoading,
  isPaused,
  isError,
  error,
  onRetry,
  children,
}: ItemsUnavailableProps) {
  const { t } = useTranslation()

  if (isLoading) {
    return <LoadingState label={t('items.loading')} />
  }
  if (isPaused) {
    return hasData ? children : <EmptyState message={t('list.offline.noList')} />
  }
  if (isError) {
    return <ItemsLoadError error={error} retrying={isFetching} onRetry={onRetry} />
  }
  return children
}
