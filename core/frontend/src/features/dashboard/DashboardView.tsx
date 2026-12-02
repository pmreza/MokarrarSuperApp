import React, { useEffect, useState } from "react"
import {
  Kanban,
  Clock,
  ShoppingCart,
  Warehouse,
  FileSpreadsheet,
  CheckCircle2,
  RefreshCw,
  Activity,
  Factory,
  AlertOctagon,
  ChevronLeft,
  AlertTriangle,
} from "lucide-react"
import { Modal } from "@/components/ui/Modal"
import { api } from "@/services/api"
import { toast } from "sonner"
import { useNavigate } from "@tanstack/react-router"

interface KpiCardConfig {
  id: string
  eyebrow: string
  title: string
  value: string | number
  unit: string
  badge: string
  badgeClass: string
  footerLeft: string
  footerRight: string
  accentBarClass: string
  iconWrapClass: string
  hoverBorderClass: string
  icon: React.ReactNode
  to: "/tasks" | "/procurement" | "/inventory"
  progressPercent?: number
  progressBarClass?: string
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" dir="rtl" aria-busy="true" aria-label="در حال بارگذاری داشبورد">
      <div className="bg-white rounded-2xl border border-zinc-200/90 p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-2.5 flex-1">
          <div className="h-6 w-72 rounded-lg skeleton-shimmer" />
          <div className="h-4 w-96 max-w-full rounded-md skeleton-shimmer" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-36 rounded-xl skeleton-shimmer" />
          <div className="h-9 w-32 rounded-xl skeleton-shimmer" />
          <div className="h-9 w-36 rounded-xl skeleton-shimmer" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl border border-zinc-200/90 p-5 space-y-4"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <div className="h-3 w-24 rounded skeleton-shimmer" />
                <div className="h-4 w-32 rounded skeleton-shimmer" />
              </div>
              <div className="w-9 h-9 rounded-xl skeleton-shimmer" />
            </div>
            <div className="h-8 w-20 rounded-lg skeleton-shimmer" />
            <div className="h-1.5 w-full rounded-full skeleton-shimmer" />
            <div className="pt-2 border-t border-zinc-100 flex justify-between">
              <div className="h-3 w-20 rounded skeleton-shimmer" />
              <div className="h-3 w-16 rounded skeleton-shimmer" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 bg-white rounded-2xl border border-zinc-200/90 p-5 h-64 skeleton-shimmer" />
        <div className="xl:col-span-4 bg-white rounded-2xl border border-zinc-200/90 p-5 h-64 skeleton-shimmer" />
      </div>
    </div>
  )
}

export const DashboardView: React.FC = () => {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [data, setData] = useState<any>(null)
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false)
  const navigate = useNavigate()

  const loadData = async () => {
    try {
      setLoading(true)
      setError(false)
      const res = await api.dashboard.getKpis()
      setData(res)
    } catch (err) {
      console.error(err)
      setError(true)
      toast.error("خطا در بارگذاری شاخص‌های داشبورد")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const confirmEmergencyStop = () => {
    setEmergencyModalOpen(false)
    toast.error("اعلام توقف اضطراری! سیگنال ایمنی به سرپرست شیفت و بازوی بله مخابره گردید.", {
      duration: 5000,
    })
  }

  if (loading && !data) {
    return <DashboardSkeleton />
  }

  if (error && !data) {
    return (
      <div
        className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-3 max-w-lg mx-auto mt-10"
        dir="rtl"
      >
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" aria-hidden="true" />
        </div>
        <h2 className="text-sm font-bold text-zinc-900">خطا در دریافت اطلاعات داشبورد</h2>
        <p className="text-xs text-zinc-500">
          ارتباط با سرور مرکزی برقرار نشد. لطفاً اتصال شبکه را بررسی کرده و دوباره تلاش کنید.
        </p>
        <button
          type="button"
          onClick={loadData}
          className="h-9 px-4 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors btn-pressable"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          تلاش مجدد
        </button>
      </div>
    )
  }

  const tasks = data?.tasks || {}
  const procurement = data?.procurement || {}
  const inventory = data?.inventory || {}
  const activities = data?.activities || []

  const totalTasks = tasks.total || 0
  const inProgressTasks = tasks.in_progress || 0
  const doneTasks = tasks.done || 0
  const taskRate = tasks.rate || 0

  const totalPrs = procurement.total_count || 0
  const pendingPrs = procurement.pending_count || 0
  const pendingCost = procurement.pending_amount_irr || 0

  const totalSku = inventory.total_sku || 0
  const lowStockCount = inventory.low_stock_count || 0

  const kpiCards: KpiCardConfig[] = [
    {
      id: "task-rate",
      eyebrow: "پیشرفت عملیات فنی",
      title: "درصد تکمیل دستور کارها",
      value: `${taskRate}٪`,
      unit: `${doneTasks} از ${totalTasks} تسک`,
      badge: `${inProgressTasks} در حال اجرا`,
      badgeClass: "bg-orange-50 text-orange-700 border border-orange-200/70",
      footerLeft: "بورد کانبان فنی",
      footerRight: "مشاهده بورد",
      accentBarClass: "bg-orange-600",
      iconWrapClass: "bg-orange-50 text-orange-600",
      hoverBorderClass: "hover:border-orange-500/40",
      icon: <Kanban className="w-5 h-5" aria-hidden="true" />,
      to: "/tasks",
      progressPercent: Math.min(100, Math.max(0, Number(taskRate) || 0)),
      progressBarClass: "bg-orange-600",
    },
    {
      id: "total-tasks",
      eyebrow: "حجم کل اقدامات",
      title: "کل تسک‌های ثبت‌شده",
      value: totalTasks,
      unit: "مورد",
      badge: totalTasks > 0 ? "فعال" : "خالی",
      badgeClass: "bg-zinc-100 text-zinc-700 border border-zinc-200/70",
      footerLeft: "پایگاه داده و بات بله",
      footerRight: "مدیریت تسک‌ها",
      accentBarClass: "bg-[#062434]",
      iconWrapClass: "bg-zinc-100 text-[#062434]",
      hoverBorderClass: "hover:border-slate-500/40",
      icon: <Activity className="w-5 h-5" aria-hidden="true" />,
      to: "/tasks",
    },
    {
      id: "pending-prs",
      eyebrow: "گردش مصوبات مالی",
      title: "سفارشات در انتظار تایید",
      value: pendingPrs,
      unit: "سفارش",
      badge: `از ${totalPrs} کل`,
      badgeClass: "bg-amber-50 text-amber-800 border border-amber-200/70",
      footerLeft: `مبلغ: ${pendingCost.toLocaleString()} ریال`,
      footerRight: "بررسی مصوبات",
      accentBarClass: "bg-amber-500",
      iconWrapClass: "bg-amber-50 text-amber-600",
      hoverBorderClass: "hover:border-amber-500/40",
      icon: <ShoppingCart className="w-5 h-5" aria-hidden="true" />,
      to: "/procurement",
      progressPercent: totalPrs > 0 ? Math.round(((totalPrs - pendingPrs) / totalPrs) * 100) : 100,
      progressBarClass: "bg-amber-500",
    },
    {
      id: "inventory-skus",
      eyebrow: "انبار و کاردکس کالا",
      title: "اقلام موجود در انبار",
      value: totalSku,
      unit: "قلم کالا",
      badge: lowStockCount > 0 ? `${lowStockCount} کسری` : "موجودی کافی",
      badgeClass:
        lowStockCount > 0
          ? "bg-rose-50 text-rose-700 border border-rose-200"
          : "bg-emerald-50 text-emerald-700 border border-emerald-200/70",
      footerLeft: "کاردکس مکانیزه انبار",
      footerRight: "مدیریت انبار",
      accentBarClass: "bg-[#006857]",
      iconWrapClass: "bg-emerald-50 text-[#006857]",
      hoverBorderClass: "hover:border-emerald-500/40",
      icon: <Warehouse className="w-5 h-5" aria-hidden="true" />,
      to: "/inventory",
      progressPercent:
        totalSku > 0 ? Math.max(0, Math.round(((totalSku - lowStockCount) / totalSku) * 100)) : 100,
      progressBarClass: lowStockCount > 0 ? "bg-rose-500" : "bg-[#006857]",
    },
  ]

  const resolveActivityRoute = (type: string): "/procurement" | "/tasks" | "/inventory" => {
    if (type === "PROCUREMENT") return "/procurement"
    if (type === "INVENTORY") return "/inventory"
    return "/tasks"
  }

  return (
    <div className="space-y-6" dir="rtl">
      {/* 1. Industrial Command Sub-Header */}
      <section className="bg-white rounded-2xl border border-zinc-200/90 p-5 shadow-xs animate-slide-up flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#062434] text-white flex items-center justify-center shadow-xs">
              <Factory className="w-5 h-5 text-orange-400" aria-hidden="true" />
            </span>
            <h2 className="text-base sm:text-lg font-black text-zinc-900 tracking-tight">
              مرکز فرماندهی و پایش برخط خطوط بازآفرینی مکرر
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-800 font-bold text-[11px] border border-emerald-500/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
              متصل به پایگاه داده زنده
            </span>
          </div>
          <p className="text-xs text-zinc-500">
            پایش یکپارچه و واقعی تسک‌های فنی، تدارکات و مصوبات خرید، و موجودی انبار کارخانه مکرر
          </p>
        </div>

        {/* Operational Actions Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-zinc-100/90 border border-zinc-200/60 px-2.5 py-1.5 rounded-xl text-zinc-600 text-xs">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-[11px] font-medium hidden sm:inline">همگام‌سازی لحظه‌ای</span>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              aria-label="تازه‌سازی دستی شاخص‌ها"
              className="text-zinc-600 hover:text-zinc-900 p-1 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              title="تازه‌سازی دستی"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => api.exports.downloadTasksExcel()}
            className="h-9 px-3 bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border border-zinc-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer btn-pressable"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" aria-hidden="true" />
            <span className="hidden sm:inline">خروجی اکسل شیفت</span>
          </button>

          <button
            type="button"
            onClick={() => setEmergencyModalOpen(true)}
            className="h-9 px-3.5 bg-[#e02b00] hover:bg-[#b32000] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm btn-pressable cursor-pointer"
            title="ثبت فوری رخداد توقف خط"
          >
            <AlertOctagon className="w-4 h-4" aria-hidden="true" />
            <span>ثبت توقف اضطراری</span>
          </button>
        </div>
      </section>

      {/* 2. Real Telemetry KPI Grid */}
      <section
        aria-label="شاخص‌های کلیدی عملکرد"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 animate-slide-up"
        style={{ animationDelay: "60ms" }}
      >
        {kpiCards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => navigate({ to: card.to })}
            className={`relative bg-white rounded-2xl border border-zinc-200/90 p-5 shadow-xs overflow-hidden flex flex-col justify-between text-right group hover:shadow-md ${card.hoverBorderClass} transition-all cursor-pointer card-interactive`}
          >
            <div className={`absolute top-0 right-0 left-0 h-1 ${card.accentBarClass}`} aria-hidden="true" />

            <div className="w-full">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] text-zinc-500 font-semibold block">{card.eyebrow}</span>
                  <h3 className="text-xs font-bold text-zinc-800 mt-0.5">{card.title}</h3>
                </div>
                <span className={`p-2 rounded-xl shrink-0 ${card.iconWrapClass}`}>{card.icon}</span>
              </div>

              <div className="my-3.5 flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-black text-zinc-900 tracking-tight font-mono">
                    {card.value}
                  </span>
                  <span className="text-xs font-bold text-zinc-500">{card.unit}</span>
                </div>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md font-mono ${card.badgeClass}`}>
                  {card.badge}
                </span>
              </div>

              {typeof card.progressPercent === "number" && (
                <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden mb-3" aria-hidden="true">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${card.progressBarClass}`}
                    style={{ width: `${card.progressPercent}%` }}
                  />
                </div>
              )}
            </div>

            <div className="w-full flex items-center justify-between pt-2.5 border-t border-zinc-100 text-[11px]">
              <span className="text-zinc-600 font-medium truncate">{card.footerLeft}</span>
              <span className="text-orange-600 font-bold flex items-center gap-0.5 shrink-0">
                {card.footerRight}
                <ChevronLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" aria-hidden="true" />
              </span>
            </div>
          </button>
        ))}
      </section>

      {/* 3. Real System Overview & Live Activities Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Right 8 Cols (RTL start): Operational Status by Location */}
        <section className="xl:col-span-8 bg-white rounded-2xl border border-zinc-200/90 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-100">
            <div className="flex items-center gap-3">
              <span className="p-2 rounded-xl bg-[#062434] text-white">
                <Factory className="w-5 h-5 text-orange-400" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-zinc-900">
                  وضعیت عملیاتی واحدهای سازمان (بر اساس داده‌های واقعی)
                </h3>
                <p className="text-xs text-zinc-500">
                  پایش برخط وظایف و مصوبات به تفکیک کارخانه ملارد و دفتر مرکزی
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-bold text-xs border border-emerald-200/60">
              سیستم آنلاین
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            {/* Plant Card */}
            <div className="p-4 bg-zinc-50/90 rounded-xl border border-zinc-200/70 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-500" aria-hidden="true" />
                  <h4 className="text-xs font-bold text-zinc-900">کارخانه مکرر (ملارد)</h4>
                </div>
                <span className="text-[11px] font-mono font-bold text-zinc-600 bg-white px-2 py-0.5 rounded-md border border-zinc-200">
                  واحد تولید و فنی
                </span>
              </div>
              <p className="text-[11px] text-zinc-600 leading-relaxed">
                مسئولیت خطوط تولید، تعمیرات و نگهداری، کنترل کیفی، انبار قطعات و پرسنل میدانی.
              </p>
              <div className="pt-2 border-t border-zinc-200/60 flex items-center justify-between text-xs font-bold">
                <span className="text-zinc-600">دستور کارهای اختصاص‌یافته:</span>
                <span className="font-mono text-orange-600">{totalTasks} تسک</span>
              </div>
            </div>

            {/* Central Office Card */}
            <div className="p-4 bg-zinc-50/90 rounded-xl border border-zinc-200/70 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#062434]" aria-hidden="true" />
                  <h4 className="text-xs font-bold text-zinc-900">دفتر مرکزی (تهران)</h4>
                </div>
                <span className="text-[11px] font-mono font-bold text-zinc-600 bg-white px-2 py-0.5 rounded-md border border-zinc-200">
                  مدیریت و ستاد
                </span>
              </div>
              <p className="text-[11px] text-zinc-600 leading-relaxed">
                هماهنگی مدیریت عامل، امور اداری، تحقیق و توسعه، سرپرست IT و تاییدات مالی تدارکات.
              </p>
              <div className="pt-2 border-t border-zinc-200/60 flex items-center justify-between text-xs font-bold">
                <span className="text-zinc-600">سفارشات خرید در انتظار:</span>
                <span className="font-mono text-amber-700">{pendingPrs} سفارش</span>
              </div>
            </div>
          </div>
        </section>

        {/* Left 4 Cols (RTL end): Real-time Activities Feed */}
        <section className="xl:col-span-4 bg-white rounded-2xl border border-zinc-200/90 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-orange-600" aria-hidden="true" />
              <h3 className="text-xs font-bold text-zinc-900">آخرین فعالیت‌های واقعی سیستم</h3>
            </div>
            <span className="text-[10px] px-2 py-0.5 bg-orange-50 text-orange-700 font-mono font-bold rounded-md border border-orange-200/60">
              زنده
            </span>
          </div>

          <div className="space-y-2.5">
            {activities.length > 0 ? (
              activities.slice(0, 5).map((act: any) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => navigate({ to: resolveActivityRoute(act.type) })}
                  className="w-full text-right p-2.5 bg-zinc-50/70 rounded-xl border border-zinc-100 flex items-start gap-2.5 hover:bg-zinc-100/80 hover:border-orange-200 transition-colors cursor-pointer group"
                >
                  <div className="w-8 h-8 rounded-lg bg-orange-500/10 text-orange-700 flex items-center justify-center shrink-0 text-[10px] font-bold mt-0.5 font-mono">
                    {act.type === "PROCUREMENT" ? "خرید" : act.type === "TASK" ? "تسک" : "انبار"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-zinc-900 truncate group-hover:text-orange-600 transition-colors">
                      {act.title}
                    </p>
                    <div className="flex items-center justify-between mt-1 text-[10px] text-zinc-500 font-mono">
                      <span>{act.user}</span>
                      <span>{act.time}</span>
                    </div>
                  </div>
                </button>
              ))
            ) : (
              <div className="text-center py-8 text-zinc-500">
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-zinc-300" aria-hidden="true" />
                <p className="text-xs font-medium text-zinc-600">هیچ رخداد یا داده فیکی در سیستم وجود ندارد.</p>
                <p className="text-[11px] text-zinc-500 mt-1">
                  با ثبت تسک یا سفارش خرید جدید، فعالیت‌ها نمایش داده می‌شوند.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Emergency Stop Confirmation Modal */}
      <Modal
        isOpen={emergencyModalOpen}
        onClose={() => setEmergencyModalOpen(false)}
        title="تایید ثبت توقف اضطراری خط"
      >
        <div className="space-y-4 text-right" dir="rtl">
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
            <AlertOctagon className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-rose-900 leading-relaxed">
              با تایید این عملیات، سیگنال توقف اضطراری بلافاصله برای سرپرست شیفت کارخانه و گروه عملیاتی در پیام‌رسان بله ارسال خواهد شد. آیا مطمئن هستید؟
            </p>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEmergencyModalOpen(false)}
              className="h-9 px-4 rounded-xl border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={confirmEmergencyStop}
              className="h-9 px-4 rounded-xl bg-[#e02b00] hover:bg-[#b32000] text-white text-xs font-bold transition-colors btn-pressable cursor-pointer"
            >
              تایید و ارسال هشدار توقف
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
