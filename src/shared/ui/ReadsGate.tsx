import { type ReactNode, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useFailureMessage } from '../hooks/use-failure-message'
import type { Reads } from '../hooks/use-reads'
import { EmptyState } from './EmptyState'
import { ErrorState } from './ErrorState'
import { LoadingState } from './LoadingState'

type ReadsErrorProps = {
  error: unknown
  message: string
  reads: Reads
}

export function ReadsError({ error, message, reads }: ReadsErrorProps) {
  const { t } = useTranslation()
  const failureMessage = useFailureMessage()
  const text = useMemo(() => failureMessage(error, message), [error, failureMessage, message])

  return (
    <ErrorState
      message={text}
      retryLabel={t('common.retry')}
      onRetry={() => void reads.refetch()}
      retrying={reads.isFetching}
    />
  )
}

type ReadsGateProps = {
  reads: Reads
  loading: string
  failed: string
  offline: string
  children: ReactNode
}

export function ReadsGate({ reads, loading, failed, offline, children }: ReadsGateProps) {
  switch (reads.phase) {
    case 'loading':
      return <LoadingState label={loading} />
    case 'offline':
      return <EmptyState message={offline} />
    case 'error':
      return <ReadsError error={reads.error} message={failed} reads={reads} />
    case 'ready':
      return children
  }
}
