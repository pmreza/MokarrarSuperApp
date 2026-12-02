import React, { useState, useEffect } from "react"
import { useLocation, useNavigate, Link } from "@tanstack/react-router"
import { Search, Bell, LogOut, ChevronLeft, Plus } from "lucide-react"
import { NAVIGATION_CONFIG } from "@/config/navigation.config"
import { CommandPalette } from "@/components/ui/CommandPalette"
import { RoleAvatar } from "@/components/ui/RoleAvatar"
import useAuth from "@/hooks/useAuth"
import { toast } from "sonner"

interface HeaderProps {
  onOpenMobileMenu?: () => void
}

export const Header: React.FC<HeaderProps> = () => {
  const [isPaletteOpen, setIsPaletteOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setIsPaletteOpen((prev) => !prev)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  // Find active nav config for dynamic title & breadcrumb
  const currentNav = NAVIGATION_CONFIG.find((item) => {
    if (item.path === "/") return location.pathname === "/"
    return location.pathname.startsWith(item.path)
  })

  const pageTitle = currentNav?.title || "سامانه یکپارچه مکرر"

  // Persian formatted date
  const todayPersian = new Intl.DateTimeFormat("fa-IR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date())

  return (
    <>
      <header
        className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-zinc-200/90 bg-white/95 px-3 sm:px-6 backdrop-blur-md shadow-2xs"
        dir="rtl"
      >
        {/* Dynamic Title & Breadcrumbs */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
              <Link to="/" className="font-bold text-zinc-700 hover:text-orange-600 transition-colors">
                مکرر بازآفرین
              </Link>
              <ChevronLeft className="w-3 h-3 text-zinc-400 shrink-0" aria-hidden="true" />
              <span className="text-zinc-500 font-medium truncate">پنل عملیات</span>
            </div>
            <h1 className="text-sm sm:text-base font-extrabold text-zinc-900 tracking-tight truncate max-w-[160px] sm:max-w-none">
              {pageTitle}
            </h1>
          </div>

          <span className="hidden lg:inline-flex bg-zinc-100/90 border border-zinc-200/60 px-2.5 py-1 rounded-lg text-zinc-600 font-mono text-xs shrink-0">
            {todayPersian}
          </span>
        </div>

        {/* Global Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Global Search Trigger (Semantic Button for Command Palette) */}
          <button
            type="button"
            onClick={() => setIsPaletteOpen(true)}
            aria-label="جستجوی سریع با کلیدهای Ctrl+K"
            className="hidden md:flex items-center justify-between w-64 px-3 py-1.5 text-xs bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 rounded-xl text-zinc-500 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Search className="w-4 h-4 text-zinc-400" aria-hidden="true" />
              <span>جستجو در سامانه...</span>
            </span>
            <kbd className="px-1.5 py-0.5 rounded bg-zinc-200/80 text-zinc-600 text-[10px] font-mono">
              Ctrl+K
            </kbd>
          </button>

          {/* Mobile Global Search Button */}
          <button
            type="button"
            onClick={() => setIsPaletteOpen(true)}
            className="md:hidden h-10 w-10 flex items-center justify-center rounded-xl text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
            title="جستجو"
            aria-label="جستجوی سریع"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>

          {/* Notifications */}
          <button
            type="button"
            onClick={() => toast.info("تمام اعلان‌های سیستم به‌روز هستند.")}
            className="relative h-10 w-10 flex items-center justify-center rounded-xl text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors"
            title="اعلان‌ها"
            aria-label="مشاهده اعلان‌ها"
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-orange-500 ring-2 ring-white" aria-hidden="true" />
          </button>

          {/* Action Button: Mokarrar Orange */}
          <button
            type="button"
            onClick={() => navigate({ to: "/tasks" })}
            className="h-9 sm:h-9 px-3 sm:px-3.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-orange-600/20 transition-all btn-pressable"
            title="ثبت تسک / خرید"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">ثبت تسک / خرید</span>
          </button>

          <div className="h-5 w-px bg-zinc-200 mx-0.5 hidden sm:block" aria-hidden="true" />

          {/* User Profile & Settings / Logout */}
          <div className="flex items-center gap-1.5">
            <Link
              to="/settings"
              className="flex items-center gap-2.5 hover:bg-zinc-100/80 p-1.5 rounded-xl transition-colors cursor-pointer group"
              title="تنظیمات حساب کاربری"
              aria-label="تنظیمات حساب کاربری"
            >
              <RoleAvatar
                role={(user as any)?.role || (user?.is_superuser ? "admin" : "worker")}
                avatarId={(user as any)?.avatar_id}
                name={user?.full_name || user?.email || "کاربر مکرر"}
                size="md"
              />
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-semibold text-zinc-900 leading-tight">
                  {user?.full_name || user?.email || "کاربر مکرر"}
                </span>
                <span className="text-[10px] text-zinc-500 leading-tight">
                  {(user as any)?.role_title || (user as any)?.role || "کارمند"}
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => logout()}
              className="h-10 w-10 flex items-center justify-center text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
              title="خروج از سامانه"
              aria-label="خروج از سامانه"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Command Palette Modal */}
      <CommandPalette isOpen={isPaletteOpen} onClose={() => setIsPaletteOpen(false)} />
    </>
  )
}
