import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { useErrorSnackbar } from '@/shared/hooks/use-error-snackbar'
import { useSnackbar } from '@/shared/hooks/use-snackbar'
import { useSyncStatus } from '@/shared/hooks/use-sync-status'

import type { Settlement } from '../../domain/expense'
import type { DeleteSettlementVariables } from '../mutations/expense-mutations'
import { expenseMutationKeys } from '../mutations/expense-mutations'
import { deleteUndoWindowMs, useDeletingRowsStore } from '../stores/deleting-rows-store'
import { settlementsKey } from './use-settlements'

export function useDeleteSettlement(communityId: string) {
  const queryClient = useQueryClient()
  const showSnackbar = useSnackbar()
  const showError = useErrorSnackbar()
  const { online } = useSyncStatus()
  const { t } = useTranslation()

  const mutation = useMutation<void, Error, DeleteSettlementVariables>({
    mutationKey: expenseMutationKeys.removeSettlement,
    onSuccess: (_result, { settlementId }) => {
      const key = settlementsKey(communityId)
      queryClient.setQueryData<Settlement[]>(key, (current = []) =>
        current.filter((settlement) => settlement.id !== settlementId),
      )
      queryClient.invalidateQueries({ queryKey: key })
    },
    onError: (error) => {
      showError(error, t('expenses.errors.deleteFailed'))
    },
    onSettled: (_result, _error, { settlementId }) => {
      useDeletingRowsStore.getState().clearDeleting(settlementId)
    },
  })

  const remove = mutation.mutate

  return useCallback(
    (settlement: Settlement) => {
      const { markDeleting, clearDeleting } = useDeletingRowsStore.getState()

      markDeleting(settlement.id)

      let undone = false
      const timer = setTimeout(() => {
        if (undone) {
          return
        }
        remove({ communityId, settlementId: settlement.id })
      }, deleteUndoWindowMs)

      showSnackbar(t(online ? 'expenses.settlementDeleted' : 'expenses.settlementDeleteQueued'), {
        label: t('common.undo'),
        onPress: () => {
          undone = true
          clearTimeout(timer)
          clearDeleting(settlement.id)
        },
      })
    },
    [remove, showSnackbar, t, communityId, online],
  )
}
