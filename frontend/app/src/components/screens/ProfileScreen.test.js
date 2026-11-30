import React from 'react'
import axios from 'axios'
import { configureStore } from '@reduxjs/toolkit'
import { act, render } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import ProfileScreen from './ProfileScreen'

jest.mock('axios', () => ({
  get: jest.fn(),
}))

test('loads profile and orders once while profile details are pending', async () => {
  axios.get.mockReturnValue(new Promise(() => {}))
  const store = configureStore({
    reducer: {
      userLogin: (state = { userInfo: { _id: 19, token: 'valid-token' } }) => state,
      userDetails: (state = { user: {} }, action) =>
        action.type === 'USER_DETAILS_REQUEST' ? { loading: true } : state,
      userUpdateProfile: (state = {}) => state,
      orderMyList: (state = { orders: [] }, action) =>
        action.type === 'ORDER_LIST_MY_REQUEST' ? { loading: true, orders: [] } : state,
    },
  })

  render(
    <Provider store={store}>
      <MemoryRouter>
        <ProfileScreen />
      </MemoryRouter>
    </Provider>
  )

  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 25))
  })

  expect(axios.get).toHaveBeenCalledTimes(2)
  expect(axios.get).toHaveBeenCalledWith('/api/users/19/', expect.any(Object))
  expect(axios.get).toHaveBeenCalledWith('/api/orders/myorders/', expect.any(Object))
})
