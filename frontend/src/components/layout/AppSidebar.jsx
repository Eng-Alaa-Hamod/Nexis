import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
  Compass,
  House,
  LogOut,
  MessageCircle,
  Search,
  UserRound,
  UserRoundPlus,
  Settings,
  Sparkles,
} from 'lucide-react'
import { logout } from '../../store/user/userSlice.jsx'
import { Button } from '../ui/button.tsx'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuItem,
  SidebarProvider,
  // SidebarTrigger,
} from '../ui/sidebar.tsx'
import { GradientText } from '../ui/gradient-text.js'
import NotificationBell from './NotificationBell.jsx'
import { selectTotalUnreadMessages } from '../../store/chat/chatSlice.jsx'

function AppSidebar() {
  const user = useSelector((state) => state.user.user)
  const unreadMessages = useSelector(selectTotalUnreadMessages)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const navigationItems = [
    { label: 'Feed', href: '/feed', icon: House },
    { label: 'Messages', href: '/chat', icon: MessageCircle },
    { label: 'Discover people', href: '/users/discover', icon: Compass },
    { label: 'Search posts', href: '/posts/search', icon: Search },
    ...(user?.id
      ? [{ label: 'My profile', href: `/users/${user.id}`, icon: UserRound }]
      : []),
    { label: 'Follow requests', href: '/follow/requests', icon: UserRoundPlus },
    { label: 'Account settings', href: '/settings/account', icon: Settings },
  ]

  const handleLogout = () => {
    dispatch(logout())
    navigate('/login', { replace: true })
  }

  return (
    <SidebarProvider>
      <Sidebar className="border-r border-indigo-100 bg-white">
        <SidebarHeader className="border-b border-indigo-100 bg-linear-to-br from-blue-50 via-white to-violet-50 px-4 py-5">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 to-violet-600 text-white shadow-lg shadow-indigo-200">
              <Sparkles className="size-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xl font-bold tracking-tight text-indigo-950"><GradientText text="Nexis" glow  /></p>
              <p className="truncate text-xs text-slate-500">
                {user?.username ? `@${user.username}` : 'Your social space'}
              </p>
            </div>
            <NotificationBell className="ml-auto shrink-0" />
          </div>
        </SidebarHeader>

        <SidebarContent className="bg-white px-2 py-3">
          <SidebarGroup>
            <SidebarGroupLabel className="px-3 text-indigo-700">
              Your space
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {navigationItems.map(({ label, href, icon: Icon }) => (
                  <SidebarMenuItem key={href}>
                    <NavLink
                      to={href}
                      end={href === '/feed'}
                      className={({ isActive }) =>
                        `flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${isActive
                          ? 'bg-linear-to-r from-blue-100 to-violet-100 font-semibold text-indigo-800 shadow-sm'
                          : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
                        }`
                      }
                    >
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 flex-1 truncate">{label}</span>
                      {href === '/chat' && unreadMessages > 0 && (
                        <span
                          className="ml-auto inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white"
                          aria-label={`${unreadMessages} unread messages`}
                        >
                          <span aria-hidden="true">
                            {unreadMessages > 99 ? '99+' : unreadMessages}
                          </span>
                        </span>
                      )}
                    </NavLink>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="border-t border-indigo-100 bg-indigo-50/50 p-3">
          <Button
            type="button"
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start gap-3 rounded-xl text-slate-600 hover:bg-violet-100/15 hover:text-red-700"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Log out
          </Button>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="min-h-svh min-w-0 bg-slate-50">
        {/* <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-indigo-100 bg-white/90 px-4 backdrop-blur">
          <SidebarTrigger className="text-indigo-700 hover:bg-indigo-50" />
          
        </header> */}
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}

export default AppSidebar
