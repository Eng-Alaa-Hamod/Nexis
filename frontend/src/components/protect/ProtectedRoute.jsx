import { useEffect } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

function ProtectedRoute() {
  const token = useSelector((state) => state.user.token)
  const navigate = useNavigate()

  useEffect(() => {
    if (!token) {
      navigate('/login', { replace: true })
    }
  }, [token, navigate])

  return token ? <Outlet /> : null
}

export default ProtectedRoute
