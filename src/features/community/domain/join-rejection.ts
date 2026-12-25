import { isValidJoinCode, normalizeJoinCode } from './join-code'
import type { JoinCommunityResult } from './join-community'

export type JoinField = 'joinCode' | 'username' | 'pin'

export type JoinRejectionMessage =
  | 'invalidJoinCode'
  | 'incompleteJoinCode'
  | 'expiredJoinCode'
  | 'invalidUsername'
  | 'usernameTaken'
  | 'invalidPin'
  | 'wrongPin'
  | 'tooManyAttempts'

export type JoinRejectionStatus = Exclude<JoinCommunityResult['status'], 'ok'>

export type JoinRejection = {
  field: JoinField
  message: JoinRejectionMessage
  code: string | null
}

const rejections: Record<JoinRejectionStatus, JoinRejection> = {
  invalid_join_code: {
    field: 'joinCode',
    message: 'invalidJoinCode',
    code: 'invalid_join_code',
  },
  expired_join_code: {
    field: 'joinCode',
    message: 'expiredJoinCode',
    code: 'expired_join_code',
  },
  invalid_username: { field: 'username', message: 'invalidUsername', code: null },
  username_taken: { field: 'username', message: 'usernameTaken', code: 'username_taken' },
  invalid_pin: { field: 'pin', message: 'invalidPin', code: null },
  wrong_pin: { field: 'pin', message: 'wrongPin', code: 'wrong_pin' },
  too_many_attempts: { field: 'pin', message: 'tooManyAttempts', code: 'too_many_attempts' },
}

export function joinRejection(status: JoinRejectionStatus, joinCode: string): JoinRejection {
  if (status === 'invalid_join_code' && !isValidJoinCode(normalizeJoinCode(joinCode))) {
    return { field: 'joinCode', message: 'incompleteJoinCode', code: null }
  }

  return rejections[status]
}
