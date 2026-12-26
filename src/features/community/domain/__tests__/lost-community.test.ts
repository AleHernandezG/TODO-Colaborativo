import { lostCommunityFrom, recoverableCommunity } from '../lost-community'

const day = 24 * 60 * 60 * 1000
const membership = { community: { id: 'c1', name: 'Casa', joinCode: 'PAN-42XK' }, username: 'Ana' }

describe('lost-community', () => {
  it('guarda lo justo para volver, sin PIN', () => {
    expect(lostCommunityFrom(membership, 5)).toEqual({
      communityName: 'Casa',
      joinCode: 'PAN-42XK',
      username: 'Ana',
      lostAt: 5,
    })
  })

  it('se ofrece durante 30 días y después no', () => {
    const lost = lostCommunityFrom(membership, 0)
    expect(recoverableCommunity(lost, 30 * day)).toBe(lost)
    expect(recoverableCommunity(lost, 30 * day + 1)).toBeNull()
    expect(recoverableCommunity(null, 0)).toBeNull()
  })
})
