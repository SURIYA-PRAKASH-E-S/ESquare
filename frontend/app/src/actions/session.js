import { USER_LOGOUT } from '../constants/UserConstants'

export const clearSessionOnUnauthorized = (dispatch, error) => {
  if (error?.response?.status === 401) {
    localStorage.removeItem('userInfo')
    dispatch({ type: USER_LOGOUT })
  }
}
