import { useTranslation } from 'react-i18next'

import type { DebtTransfer } from '../../domain/expense'
import { formatCents } from '../../domain/money'

export function useDebtTexts(transfer: DebtTransfer, selfId: string | null) {
  const { t } = useTranslation()
  const { fromMemberId, fromUsername: from, toMemberId, toUsername: to } = transfer
  const amount = formatCents(transfer.amountCents)

  if (selfId !== null && toMemberId === selfId) {
    return {
      name: from,
      debt: t('expenses.debt.owesYou', { amount }),
      settleLabel: t('expenses.settleWith', { name: from, amount }),
      title: t('expenses.settleTitle', { name: from }),
      body: t('expenses.settleBody.owesYou', { name: from, amount }),
    }
  }

  if (selfId !== null && fromMemberId === selfId) {
    return {
      name: to,
      debt: t('expenses.debt.youOwe', { amount }),
      settleLabel: t('expenses.settleWith', { name: to, amount }),
      title: t('expenses.settleTitle', { name: to }),
      body: t('expenses.settleBody.youOwe', { name: to, amount }),
    }
  }

  return {
    name: from,
    debt: t('expenses.debt.between', { amount, name: to }),
    settleLabel: t('expenses.settleBetween', { from, to, amount }),
    title: t('expenses.settleTitleBetween', { from, to }),
    body: t('expenses.settleBody.between', { from, to, amount }),
  }
}
