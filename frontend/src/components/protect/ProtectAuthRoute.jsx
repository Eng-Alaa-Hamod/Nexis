import { Navigate, Outlet } from 'react-router-dom'
import { useSelector } from 'react-redux'

function ProtectAuthRoute() {
  const token = useSelector((state) => state.user.token);
  return token ? <Navigate to="/feed" replace /> : <Outlet />
}

export default ProtectAuthRoute
