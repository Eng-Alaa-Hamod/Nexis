import {
  Compass,
  House,
  Menu,
  Search,
  Settings,
  UserRound,
  UserRoundPlus,
  Users,
} from "lucide-react";
import { useState } from "react";
import { useSelector } from "react-redux";
import { NavLink, Outlet } from "react-router-dom";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "../ui/drawer";
import { GradientText } from "../ui/gradient-text";

export const BottomNavbar = () => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const user = useSelector((state) => state.user.user);

  const items = [
    { icon: House, label: "Feed", to: "/feed", end: true },
    ...(user?.id
      ? [{ icon: UserRound, label: "Profile", to: `/users/${user.id}` }]
      : []),
    { icon: Compass, label: "Discover", to: "/users/discover" },
    { icon: Search, label: "Search", to: "/posts/search" },
  ]

  const navigationItems = [
    { icon: House, label: "Feed", to: "/feed", end: true },
    { icon: Compass, label: "Discover people", to: "/users/discover" },
    { icon: Search, label: "Search posts", to: "/posts/search" },
    ...(user?.id
      ? [
        { icon: UserRound, label: "My profile", to: `/users/${user.id}` },
        {
          icon: Users,
          label: "My followers",
          to: `/users/${user.id}/followers`,
        },
        {
          icon: Users,
          label: "My following",
          to: `/users/${user.id}/following`,
        },
      ]
      : []),
    { icon: UserRoundPlus, label: "Follow requests", to: "/follow/requests" },
    { icon: Settings, label: "Account settings", to: "/settings/account" },
  ]

  return (
    <div className="min-h-svh bg-slate-50">
      <main className="min-w-0 pb-20">
        <Outlet />
      </main>
      <nav
        aria-label="Main navigation"
        className="fixed inset-x-0 bottom-0 z-10 border-t border-indigo-100 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-lg backdrop-blur"
      >
        <div className="mx-auto flex h-16 max-w-screen-sm items-center justify-around">
          {items.map(({ icon: Icon, label, to, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              aria-label={label}
              className={({ isActive }) =>
                `flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs transition-colors ${isActive
                  ? "font-semibold text-indigo-700"
                  : "text-slate-500 hover:text-indigo-600"
                }`
              }
            >
              <Icon className="size-5" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}

          <Drawer showSwipeHandle open={isDrawerOpen} onOpenChange={setIsDrawerOpen} swipeDirection="down">
            <DrawerTrigger
              aria-label="All pages"
              className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-xs text-slate-500 transition-colors hover:text-indigo-600"
            >
              <Menu className="size-5" aria-hidden="true" />
              <span>More</span>
            </DrawerTrigger>
            <DrawerContent className="mx-auto w-full max-w-screen-sm rounded-t-2xl border-indigo-100 bg-white pb-[calc(env(safe-area-inset-bottom)+1rem)]">
              <DrawerHeader className="px-5 pb-3 pt-5 text-left">
                <DrawerTitle className="text-lg font-semibold text-indigo-950">
                  <GradientText text="Nexis" glow />
                </DrawerTitle>
              </DrawerHeader>
              <nav aria-label="All pages" className="overflow-y-auto px-3 pb-2">
                <ul className="flex flex-col gap-1">
                  {navigationItems.map(({ icon: Icon, label, to, end }) => (
                    <li key={to}>
                      <NavLink
                        to={to}
                        end={end}
                        onClick={() => setIsDrawerOpen(false)}
                        className={({ isActive }) =>
                          `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors ${isActive
                            ? "bg-indigo-50 font-semibold text-indigo-800"
                            : "text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                          }`
                        }
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>
            </DrawerContent>
          </Drawer>
        </div>
      </nav>
    </div>
  );
};
