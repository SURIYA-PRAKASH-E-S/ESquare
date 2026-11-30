import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'

export default function ProtectedRoute({ adminOnly = false, children }) {
  const { userInfo } = useSelector((state) => state.userLogin)
  const location = useLocation()

  if (!userInfo?.token) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />
  }

  if (adminOnly && !userInfo.isAdmin) {
    return <Navigate to='/' replace />
  }

  return children
}
