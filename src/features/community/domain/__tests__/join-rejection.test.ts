import { joinRejection, type JoinRejectionStatus } from '../join-rejection'

describe('joinRejection', () => {
  it.each<[JoinRejectionStatus, string, string]>([
    ['invalid_join_code', 'joinCode', 'invalidJoinCode'],
    ['expired_join_code', 'joinCode', 'expiredJoinCode'],
    ['username_taken', 'username', 'usernameTaken'],
    ['wrong_pin', 'pin', 'wrongPin'],
    ['too_many_attempts', 'pin', 'tooManyAttempts'],
  ])('%s va al campo %s con su código', (status, field, message) => {
    expect(joinRejection(status, 'PAN-42XK')).toEqual({ field, message, code: status })
  })

  it.each<[JoinRejectionStatus, string, string]>([
    ['invalid_username', 'username', 'invalidUsername'],
    ['invalid_pin', 'pin', 'invalidPin'],
  ])('%s se detecta en el móvil y no lleva código del servidor', (status, field, message) => {
    expect(joinRejection(status, 'PAN-42XK')).toEqual({ field, message, code: null })
  })

  it.each(['', 'PAN-4'])('con el código a medias (%p) no dice que no existe', (joinCode) => {
    expect(joinRejection('invalid_join_code', joinCode)).toEqual({
      field: 'joinCode',
      message: 'incompleteJoinCode',
      code: null,
    })
  })
})
