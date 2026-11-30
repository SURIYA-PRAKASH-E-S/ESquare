import { clearSessionOnUnauthorized } from './session'
import { USER_LOGOUT } from '../constants/UserConstants'

test('clears the stored session after an unauthorized response', () => {
  const dispatch = jest.fn()
  localStorage.setItem('userInfo', JSON.stringify({ token: 'invalid-token' }))

  clearSessionOnUnauthorized(dispatch, { response: { status: 401 } })

  expect(localStorage.getItem('userInfo')).toBeNull()
  expect(dispatch).toHaveBeenCalledWith({ type: USER_LOGOUT })
})
