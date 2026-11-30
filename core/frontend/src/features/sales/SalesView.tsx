import React, { useEffect, useState } from "react"
import {
  Users2,
  Plus,
  RefreshCw,
  Phone,
  Building2,
  MapPin,
  TrendingUp,
  Briefcase,
  CheckCircle2,
  Trash2,
  Edit2,
  ArrowLeft,
  ArrowRight,
  Search,
  Eye,
  MessageSquare,
  FileCheck2,
} from "lucide-react"
import { Link } from "@tanstack/react-router"
import { DataTable, type Column } from "@/components/ui/DataTable"
import { Modal } from "@/components/ui/Modal"
import { JalaliDatePicker } from "@/components/ui/JalaliDatePicker"
import { api } from "@/services/api"
import { toast } from "sonner"

const CUSTOMER_STATUS_MAP: Record<string, { label: string; cls: string }> = {
  lead: { label: "سرنخ جدید", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  active: { label: "مشتری فعال", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  vip: { label: "مشتری کلیدی (VIP)", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  inactive: { label: "غیرفعال", cls: "bg-zinc-100 text-zinc-500 border-zinc-200" },
}

const DEAL_STAGES = [
  { id: "new_lead", title: "سرنخ جدید", dot: "bg-blue-500" },
  { id: "contacted", title: "تماس و نیازسنجی", dot: "bg-indigo-500" },
  { id: "proposal", title: "ارسال پیش‌فاکتور", dot: "bg-amber-500" },
  { id: "negotiation", title: "مذاکره نهایی", dot: "bg-orange-500" },
  { id: "won", title: "فروش قطعی", dot: "bg-emerald-500" },
]

export const SalesView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"customers" | "deals">("customers")
  const [customers, setCustomers] = useState<any[]>([])
  const [deals, setDeals] = useState<any[]>([])
  const [kpis, setKpis] = useState<any>({
    total_customers: 0,
    active_leads: 0,
    open_pipeline_value: 0,
    won_value: 0,
    conversion_rate: 0,
  })
  const [members, setMembers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")

  // Customer modal state
  const [isCustModalOpen, setIsCustModalOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<any>(null)
  const [custName, setCustName] = useState("")
  const [custCompany, setCustCompany] = useState("")
  const [custPhone, setCustPhone] = useState("")
  const [custEmail, setCustEmail] = useState("")
  const [custCity, setCustCity] = useState("")
  const [custType, setCustType] = useState("B2B")
  const [custStatus, setCustStatus] = useState("lead")
  const [custAssigneeId, setCustAssigneeId] = useState("")
  const [custNotes, setCustNotes] = useState("")
  const [custLastPurchaseDate, setCustLastPurchaseDate] = useState("")
  const [custReorderCycleDays, setCustReorderCycleDays] = useState<string>("")

  // Deal modal state
  const [isDealModalOpen, setIsDealModalOpen] = useState(false)
  const [dealTitle, setDealTitle] = useState("")
  const [dealCustomerId, setDealCustomerId] = useState("")
  const [dealAmount, setDealAmount] = useState("")
  const [dealStage, setDealStage] = useState("new_lead")
  const [dealCloseDate, setDealCloseDate] = useState("۱۴۰۵/۰۴/۱۵")
  const [dealOwnerId, setDealOwnerId] = useState("")
  const [dealNotes, setDealNotes] = useState("")

  // Customer 360 Profile Modal (Contacts + Activity Timeline)
  const [profileCustomer, setProfileCustomer] = useState<any>(null)
  const [contacts, setContacts] = useState<any[]>([])
  const [activities, setActivities] = useState<any[]>([])
  const [cntName, setCntName] = useState("")
  const [cntJob, setCntJob] = useState("")
  const [cntPhone, setCntPhone] = useState("")
  const [actType, setActType] = useState("call")
  const [actSummary, setActSummary] = useState("")
  const [actNextDate, setActNextDate] = useState("")

  const openCustomer360 = async (cust: any) => {
    setProfileCustomer(cust)
    try {
      const [cList, aList] = await Promise.all([
        api.sales.listContacts(cust.id),
        api.sales.listActivities(cust.id),
      ])
      setContacts(cList || [])
      setActivities(aList || [])
    } catch {
      setContacts([])
      setActivities([])
    }
  }

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profileCustomer || !cntName.trim()) return
    try {
      const created = await api.sales.createContact(profileCustomer.id, {
        full_name: cntName.trim(),
        job_title: cntJob.trim(),
        phone: cntPhone.trim(),
      })
      setContacts((prev) => [...prev, created])
      setCntName("")
      setCntJob("")
      setCntPhone("")
      toast.success("مخاطب جدید به شرکت اضافه شد.")
    } catch {
      toast.error("خطا در ثبت مخاطب")
    }
  }

  const handleDeleteContact = async (contactId: string) => {
    try {
      await api.sales.deleteContact(contactId)
      setContacts((prev) => prev.filter((c) => c.id !== contactId))
    } catch {
      toast.error("خطا در حذف مخاطب")
    }
  }

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profileCustomer || !actSummary.trim()) return
    try {
      const created = await api.sales.createActivity(profileCustomer.id, {
        activity_type: actType,
        summary: actSummary.trim(),
        next_followup_date: actNextDate.trim(),
      })
      setActivities((prev) => [created, ...prev])
      setActSummary("")
      setActNextDate("")
      toast.success("گزارش تماس / پیگیری ثبت شد.")
    } catch {
      toast.error("خطا در ثبت فعالیت")
    }
  }

  const loadAll = async () => {
    try {
      setLoading(true)
      const [custs, dealsList, kpiData, mems] = await Promise.all([
        api.sales.listCustomers(),
        api.sales.listDeals(),
        api.sales.getKpis(),
        api.tasks.getMembers(),
      ])
      setCustomers(custs || [])
      setDeals(dealsList || [])
      setKpis(kpiData || {})
      setMembers(mems || [])
      if (mems?.length > 0 && !custAssigneeId) {
        setCustAssigneeId(mems[0].id)
        setDealOwnerId(mems[0].id)
      }
    } catch {
      toast.error("خطا در بارگذاری اطلاعات فروش و مشتریان")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const openCreateCustomer = () => {
    setEditingCustomer(null)
    setCustName("")
    setCustCompany("")
    setCustPhone("")
    setCustEmail("")
    setCustCity("")
    setCustType("B2B")
    setCustStatus("lead")
    setCustNotes("")
    setCustLastPurchaseDate("")
    setCustReorderCycleDays("")
    setIsCustModalOpen(true)
  }

  const openEditCustomer = (c: any) => {
    setEditingCustomer(c)
    setCustName(c.name || "")
    setCustCompany(c.company || "")
    setCustPhone(c.phone || "")
    setCustEmail(c.email || "")
    setCustCity(c.city || "")
    setCustType(c.customer_type || "B2B")
    setCustStatus(c.status || "lead")
    setCustAssigneeId(c.assigned_to_id || "")
    setCustNotes(c.notes || "")
    setCustLastPurchaseDate(c.last_purchase_date || "")
    setCustReorderCycleDays(c.reorder_cycle_days ? String(c.reorder_cycle_days) : "")
    setIsCustModalOpen(true)
  }

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!custName.trim()) {
      toast.error("نام مشتری یا نماینده الزامی است.")
      return
    }
    const assigned = members.find((m) => String(m.id) === String(custAssigneeId))
    const payload = {
      name: custName.trim(),
      company: custCompany.trim(),
      phone: custPhone.trim(),
      email: custEmail.trim(),
      city: custCity.trim(),
      customer_type: custType,
      status: custStatus,
      assigned_to_id: custAssigneeId,
      assigned_to_name: assigned ? assigned.name : "",
      notes: custNotes.trim(),
      last_purchase_date: custLastPurchaseDate.trim() || undefined,
      reorder_cycle_days: custReorderCycleDays ? Number(custReorderCycleDays) : undefined,
    }

    try {
      if (editingCustomer) {
        await api.sales.updateCustomer(editingCustomer.id, payload)
        toast.success("مشخصات مشتری بروزرسانی شد.")
      } else {
        await api.sales.createCustomer(payload)
        toast.success("مشتری جدید با موفقیت ثبت شد.")
      }
      setIsCustModalOpen(false)
      loadAll()
    } catch {
      toast.error("خطا در ذخیره اطلاعات مشتری")
    }
  }

  const handleDeleteCustomer = async (id: string) => {
    if (!confirm("آیا از حذف این مشتری اطمینان دارید؟")) return
    try {
      await api.sales.deleteCustomer(id)
      toast.success("مشتری حذف شد.")
      loadAll()
    } catch {
      toast.error("خطا در حذف مشتری")
    }
  }

  const handleCreateDeal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!dealTitle.trim()) {
      toast.error("عنوان فرصت فروش الزامی است.")
      return
    }
    const cust = customers.find((c) => c.id === dealCustomerId)
    const owner = members.find((m) => String(m.id) === String(dealOwnerId))
    try {
      await api.sales.createDeal({
        title: dealTitle.trim(),
        customer_id: dealCustomerId,
        customer_name: cust ? cust.company || cust.name : "",
        amount: Number(dealAmount) || 0,
        stage: dealStage,
        expected_close_date: dealCloseDate,
        owner_id: dealOwnerId,
        owner_name: owner ? owner.name : "",
        notes: dealNotes.trim(),
      })
      toast.success("فرصت فروش جدید ثبت شد.")
      setIsDealModalOpen(false)
      setDealTitle("")
      setDealAmount("")
      setDealNotes("")
      loadAll()
    } catch {
      toast.error("خطا در ثبت فرصت فروش")
    }
  }

  const handleMoveDealStage = async (dealId: string, newStage: string) => {
    try {
      await api.sales.updateDeal(dealId, { stage: newStage })
      toast.success("مرحله معامله بروزرسانی شد.")
      loadAll()
    } catch {
      toast.error("خطا در تغییر مرحله معامله")
    }
  }

  const handleDeleteDeal = async (dealId: string) => {
    try {
      await api.sales.deleteDeal(dealId)
      toast.success("فرصت فروش حذف شد.")
      loadAll()
    } catch {
      toast.error("خطا در حذف فرصت فروش")
    }
  }

  const filteredCustomers = customers.filter((c) => {
    if (statusFilter !== "all" && c.status !== statusFilter) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      return (
        (c.name || "").toLowerCase().includes(q) ||
        (c.company || "").toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q) ||
        (c.city || "").toLowerCase().includes(q)
      )
    }
    return true
  })

  const customerColumns: Column<any>[] = [
    {
      header: "مشتری / شرکت",
      cell: (row) => (
        <div>
          <span className="font-bold text-xs text-zinc-900 block">{row.name}</span>
          {row.company && (
            <span className="text-[11px] text-zinc-500 flex items-center gap-1 mt-0.5">
              <Building2 className="w-3 h-3 text-zinc-400" />
              {row.company}
            </span>
          )}
        </div>
      ),
    },
    {
      header: "شماره تماس و شهر",
      cell: (row) => (
        <div className="text-xs space-y-0.5">
          <span className="font-mono text-zinc-700 flex items-center gap-1" dir="ltr">
            <Phone className="w-3 h-3 text-zinc-400" />
            {row.phone || "—"}
          </span>
          {row.city && (
            <span className="text-[10px] text-zinc-400 flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {row.city}
            </span>
          )}
        </div>
      ),
    },
    {
      header: "وضعیت",
      cell: (row) => {
        const st = CUSTOMER_STATUS_MAP[row.status] || CUSTOMER_STATUS_MAP.lead
        return (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${st.cls}`}>
            {st.label}
          </span>
        )
      },
    },
    {
      header: "کارشناس و یادآور خرید",
      cell: (row) => (
        <div className="space-y-0.5">
          <span className="text-xs text-zinc-700 font-medium block">{row.assigned_to_name || "—"}</span>
          {row.next_reorder_date && (
            <span className="inline-block px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-mono font-bold">
              خرید بعدی: {row.next_reorder_date}
            </span>
          )}
        </div>
      ),
    },
    {
      header: "مجموع خرید (ریال)",
      cell: (row) => (
        <span className="text-xs font-mono font-bold text-zinc-800">
          {(row.total_orders_value || 0).toLocaleString()}
        </span>
      ),
    },
    {
      header: "عملیات",
      cell: (row) => (
        <div className="flex items-center justify-center gap-1">
          <button
            onClick={() => openCustomer360(row)}
            className="p-2 text-zinc-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
            title="پروفایل ۳۶۰ درجه (مخاطبین و تماس‌ها)"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => openEditCustomer(row)}
            className="p-2 text-zinc-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg cursor-pointer"
            title="ویرایش مشتری"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleDeleteCustomer(row.id)}
            className="p-2 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
            title="حذف"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
      className: "w-24 text-center",
    },
  ]

  return (
    <div className="space-y-5" dir="rtl">
      {/* Header Toolbar */}
      <div className="bg-white rounded-2xl border border-zinc-200/90 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#062434] text-white flex items-center justify-center">
              <Users2 className="w-5 h-5 text-orange-400" />
            </span>
            <h1 className="text-base sm:text-lg font-black text-zinc-900">
              فروش، مشتریان و پایپ‌لاین معاملات (CRM)
            </h1>
            <span className="px-2.5 py-0.5 rounded-full font-bold text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200">
              فعال
            </span>
          </div>
          <p className="text-xs text-zinc-500">
            مدیریت پرونده مشتریان، پیگیری سرنخ‌های فروش و کنترل مراحل قراردادها
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 bg-zinc-100 rounded-xl border border-zinc-200/80">
            <button
              onClick={() => setActiveTab("customers")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === "customers" ? "bg-white text-orange-600 shadow-2xs" : "text-zinc-600"
              }`}
            >
              مشتریان ({customers.length})
            </button>
            <button
              onClick={() => setActiveTab("deals")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === "deals" ? "bg-white text-orange-600 shadow-2xs" : "text-zinc-600"
              }`}
            >
              پایپ‌لاین فروش ({deals.length})
            </button>
          </div>

          <button
            onClick={loadAll}
            className="p-2 text-zinc-500 hover:text-zinc-800 border border-zinc-200 rounded-xl cursor-pointer"
            title="بروزرسانی"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-orange-600" : ""}`} />
          </button>

          <Link
            to="/contracts"
            className="h-9 px-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border border-zinc-200 rounded-xl text-xs font-bold flex items-center gap-1.5"
          >
            <FileCheck2 className="w-4 h-4 text-orange-600" />
            <span>مدیریت قراردادها</span>
          </Link>

          <button
            type="button"
            onClick={async () => {
              try {
                const res = await api.sales.checkReorderReminders()
                toast.success(
                  res.alarms_triggered > 0
                    ? `${res.alarms_triggered} آلارم خرید مجدد برای مدیر و کارشناس ارسال شد.`
                    : "در حال حاضر مشتری سررسیدشده‌ای برای خرید مجدد وجود ندارد."
                )
              } catch {
                toast.error("خطا در بررسی آلارم‌های خرید مجدد")
              }
            }}
            className="h-9 px-3 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold cursor-pointer"
          >
            بررسی آلارم خرید مجدد
          </button>

          {activeTab === "customers" ? (
            <button
              onClick={openCreateCustomer}
              className="h-9 px-4 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>ثبت مشتری جدید</span>
            </button>
          ) : (
            <button
              onClick={() => setIsDealModalOpen(true)}
              className="h-9 px-4 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>ثبت فرصت فروش</span>
            </button>
          )}
        </div>
      </div>

      {/* Real-Data KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-zinc-200/90 p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 font-semibold">
            <span>کل مشتریان ثبت‌شده</span>
            <Users2 className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-zinc-900 font-mono mt-2">{kpis.total_customers || 0}</div>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200/90 p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 font-semibold">
            <span>سرنخ‌های در حال پیگیری</span>
            <TrendingUp className="w-4 h-4 text-orange-600" />
          </div>
          <div className="text-2xl font-black text-zinc-900 font-mono mt-2">{kpis.active_leads || 0}</div>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200/90 p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 font-semibold">
            <span>ارزش پایپ‌لاین باز (ریال)</span>
            <Briefcase className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-lg sm:text-xl font-black text-zinc-900 font-mono mt-2 truncate">
            {(kpis.open_pipeline_value || 0).toLocaleString()}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200/90 p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 font-semibold">
            <span>فروش قطعی‌شده (ریال)</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-lg sm:text-xl font-black text-emerald-700 font-mono mt-2 truncate">
            {(kpis.won_value || 0).toLocaleString()}
          </div>
        </div>
      </div>

      {/* Content */}
      {activeTab === "customers" ? (
        <div className="space-y-3">
          <div className="bg-white p-3 rounded-xl border border-zinc-200/90 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو بر اساس نام، شرکت، موبایل یا شهر..."
                className="w-full pr-9 pl-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-hidden focus:bg-white focus:border-orange-500"
              />
              <Search className="w-4 h-4 text-zinc-400 absolute right-2.5 top-2 pointer-events-none" />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-zinc-50 border border-zinc-200 rounded-lg font-medium cursor-pointer"
            >
              <option value="all">همه وضعیت‌ها</option>
              <option value="lead">سرنخ جدید</option>
              <option value="active">مشتری فعال</option>
              <option value="vip">مشتری کلیدی (VIP)</option>
              <option value="inactive">غیرفعال</option>
            </select>
          </div>

          <DataTable
            columns={customerColumns}
            data={filteredCustomers}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {DEAL_STAGES.map((col, colIdx) => {
            const colDeals = deals.filter((d) => d.stage === col.id)
            const prevStage = colIdx > 0 ? DEAL_STAGES[colIdx - 1].id : null
            const nextStage = colIdx < DEAL_STAGES.length - 1 ? DEAL_STAGES[colIdx + 1].id : null

            return (
              <div
                key={col.id}
                className="flex flex-col rounded-2xl p-3 bg-zinc-100/70 border border-zinc-200/90 min-h-[160px] md:min-h-[420px]"
              >
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-zinc-200">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${col.dot}`} />
                    <span className="text-xs font-bold text-zinc-900">{col.title}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-white text-[10px] font-mono font-bold text-zinc-600 border border-zinc-200">
                    {colDeals.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1">
                  {colDeals.map((deal) => (
                    <div
                      key={deal.id}
                      className="bg-white p-3 rounded-xl border border-zinc-200/80 shadow-2xs space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-xs font-bold text-zinc-900 leading-snug">{deal.title}</h4>
                        <button
                          onClick={() => handleDeleteDeal(deal.id)}
                          className="text-zinc-300 hover:text-rose-500 cursor-pointer shrink-0"
                          title="حذف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {deal.customer_name && (
                        <div className="text-[11px] text-zinc-500 flex items-center gap-1">
                          <Building2 className="w-3 h-3" />
                          <span>{deal.customer_name}</span>
                        </div>
                      )}
                      <div className="text-xs font-mono font-black text-orange-600">
                        {(deal.amount || 0).toLocaleString()} ریال
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-zinc-400">
                        <span>{deal.owner_name || "کارشناس فروش"}</span>
                        <span className="font-mono">{deal.expected_close_date}</span>
                      </div>

                      <div className="pt-2 border-t border-zinc-100 flex items-center justify-between gap-1">
                        {prevStage ? (
                          <button
                            onClick={() => handleMoveDealStage(deal.id, prevStage)}
                            className="px-2 py-1 text-[10px] text-zinc-500 hover:bg-zinc-100 rounded flex items-center gap-1 cursor-pointer"
                          >
                            <ArrowRight className="w-3 h-3" />
                            <span>قبلی</span>
                          </button>
                        ) : <span />}
                        {nextStage ? (
                          <button
                            onClick={() => handleMoveDealStage(deal.id, nextStage)}
                            className="px-2 py-1 text-[10px] font-bold text-orange-600 hover:bg-orange-50 rounded flex items-center gap-1 cursor-pointer"
                          >
                            <span>مرحله بعد</span>
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                        ) : <span />}
                      </div>
                    </div>
                  ))}
                  {colDeals.length === 0 && (
                    <p className="text-[11px] text-zinc-400 text-center py-6">موردی نیست</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Customer Create / Edit Modal */}
      <Modal
        isOpen={isCustModalOpen}
        onClose={() => setIsCustModalOpen(false)}
        title={editingCustomer ? "ویرایش اطلاعات مشتری" : "ثبت مشتری / سرنخ جدید"}
        maxWidth="lg"
      >
        <form onSubmit={handleSaveCustomer} className="space-y-4 text-right" dir="rtl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">نام مشتری / نماینده *</label>
              <input
                type="text"
                required
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">نام شرکت / سازمان</label>
              <input
                type="text"
                value={custCompany}
                onChange={(e) => setCustCompany(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">شماره تماس</label>
              <input
                type="tel"
                dir="ltr"
                value={custPhone}
                onChange={(e) => setCustPhone(e.target.value)}
                placeholder="0912..."
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl font-mono text-left"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">ایمیل</label>
              <input
                type="email"
                dir="ltr"
                value={custEmail}
                onChange={(e) => setCustEmail(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl font-mono text-left"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">شهر / استان</label>
              <input
                type="text"
                value={custCity}
                onChange={(e) => setCustCity(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">نوع مشتری</label>
              <select
                value={custType}
                onChange={(e) => setCustType(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl"
              >
                <option value="B2B">شرکتی / صنعتی (B2B)</option>
                <option value="distributor">نماینده / پخش‌کننده</option>
                <option value="B2C">مصرف‌کننده نهایی (B2C)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">وضعیت پرونده</label>
              <select
                value={custStatus}
                onChange={(e) => setCustStatus(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl"
              >
                <option value="lead">سرنخ جدید</option>
                <option value="active">مشتری فعال</option>
                <option value="vip">مشتری کلیدی (VIP)</option>
                <option value="inactive">غیرفعال</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">کارشناس فروش مسئول</label>
              <select
                value={custAssigneeId}
                onChange={(e) => setCustAssigneeId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">یادداشت و سوابق مذاکره</label>
            <textarea
              rows={2}
              value={custNotes}
              onChange={(e) => setCustNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl"
            />
          </div>

          {/* Reorder Cycle & Alarm Scheduling */}
          <div className="p-3.5 rounded-xl border border-orange-200/80 bg-orange-50/40 space-y-3">
            <div className="text-xs font-bold text-zinc-800">
              زمان‌بندی خرید مجدد و آلارم خودکار (ارسال به مدیر و کارشناس ثبت‌کننده)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <JalaliDatePicker
                label="تاریخ آخرین خرید"
                value={custLastPurchaseDate}
                onChange={setCustLastPurchaseDate}
              />
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 mb-1">
                  دوره نیاز مجدد (روز)
                </label>
                <input
                  type="number"
                  min="1"
                  max="3650"
                  placeholder="مثلاً 30 روز"
                  value={custReorderCycleDays}
                  onChange={(e) => setCustReorderCycleDays(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-zinc-200 rounded-xl font-mono"
                />
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {[15, 30, 45, 60, 90].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setCustReorderCycleDays(String(d))}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border cursor-pointer ${
                        custReorderCycleDays === String(d)
                          ? "bg-orange-500 text-white border-orange-500"
                          : "bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-100"
                      }`}
                    >
                      {d} روز
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsCustModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 rounded-xl cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 rounded-xl cursor-pointer"
            >
              ذخیره اطلاعات
            </button>
          </div>
        </form>
      </Modal>

      {/* Deal Create Modal */}
      <Modal
        isOpen={isDealModalOpen}
        onClose={() => setIsDealModalOpen(false)}
        title="ثبت فرصت فروش جدید"
        maxWidth="lg"
      >
        <form onSubmit={handleCreateDeal} className="space-y-4 text-right" dir="rtl">
          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">عنوان معامله / سفارش *</label>
            <input
              type="text"
              required
              value={dealTitle}
              onChange={(e) => setDealTitle(e.target.value)}
              placeholder="مثلاً: تامین ۵ تن گرانول پلیمری بازیافتی"
              className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">مشتری مرتبط</label>
              <select
                value={dealCustomerId}
                onChange={(e) => setDealCustomerId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl"
              >
                <option value="">انتخاب مشتری...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company ? `${c.company} (${c.name})` : c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">مبلغ برآوردی (ریال)</label>
              <input
                type="number"
                min="0"
                value={dealAmount}
                onChange={(e) => setDealAmount(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">مرحله فعلی</label>
              <select
                value={dealStage}
                onChange={(e) => setDealStage(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl"
              >
                {DEAL_STAGES.map((s) => (
                  <option key={s.id} value={s.id}>{s.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">مسئول پیگیری فروش</label>
              <select
                value={dealOwnerId}
                onChange={(e) => setDealOwnerId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} ({m.role})</option>
                ))}
              </select>
            </div>
          </div>

          <JalaliDatePicker
            label="تاریخ پیش‌بینی بستن معامله"
            value={dealCloseDate}
            onChange={setDealCloseDate}
          />

          <div className="pt-3 border-t border-zinc-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsDealModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 rounded-xl cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 rounded-xl cursor-pointer"
            >
              ثبت فرصت فروش
            </button>
          </div>
        </form>
      </Modal>

      {/* Customer 360° Profile Modal (Contacts + Activity Timeline) */}
      <Modal
        isOpen={Boolean(profileCustomer)}
        onClose={() => setProfileCustomer(null)}
        title={profileCustomer ? `پروفایل ۳۶۰ درجه: ${profileCustomer.company || profileCustomer.name}` : ""}
        maxWidth="xl"
      >
        {profileCustomer && (
          <div className="space-y-5 text-right" dir="rtl">
            {/* Multi-Contact Section */}
            <div className="p-3.5 rounded-xl border border-zinc-200 bg-zinc-50/70 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                  <Users2 className="w-4 h-4 text-blue-600" />
                  مخاطبین و رابطین شرکت ({contacts.length})
                </span>
              </div>
              <div className="space-y-2 max-h-36 overflow-y-auto">
                {contacts.map((cnt) => (
                  <div key={cnt.id} className="flex items-center justify-between p-2.5 bg-white rounded-lg border border-zinc-200 text-xs">
                    <div>
                      <span className="font-bold text-zinc-900">{cnt.full_name}</span>
                      {cnt.job_title && <span className="text-zinc-500 mr-2">({cnt.job_title})</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-zinc-600" dir="ltr">{cnt.phone}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteContact(cnt.id)}
                        className="text-zinc-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {contacts.length === 0 && (
                  <p className="text-[11px] text-zinc-400">هنوز مخاطب جداگانه‌ای برای این شرکت ثبت نشده است.</p>
                )}
              </div>
              <form onSubmit={handleAddContact} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-zinc-200/70">
                <input
                  type="text"
                  required
                  placeholder="نام رابط *"
                  value={cntName}
                  onChange={(e) => setCntName(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg"
                />
                <input
                  type="text"
                  placeholder="سمت (مثلاً مدیر خرید)"
                  value={cntJob}
                  onChange={(e) => setCntJob(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg"
                />
                <input
                  type="tel"
                  dir="ltr"
                  placeholder="شماره تماس"
                  value={cntPhone}
                  onChange={(e) => setCntPhone(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg font-mono text-left"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  افزودن مخاطب
                </button>
              </form>
            </div>

            {/* Activity & Follow-up Timeline */}
            <div className="p-3.5 rounded-xl border border-zinc-200 bg-zinc-50/70 space-y-3">
              <div className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-orange-600" />
                <span>تاریخچه تماس‌ها، جلسات و پیگیری‌ها ({activities.length})</span>
              </div>
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {activities.map((act) => (
                  <div key={act.id} className="p-2.5 bg-white rounded-lg border border-zinc-200 text-xs space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-zinc-400">
                      <span className="font-bold text-orange-600">{act.activity_type}</span>
                      <span>ثبت‌کننده: {act.created_by_name}</span>
                    </div>
                    <p className="text-zinc-800">{act.summary}</p>
                    {act.next_followup_date && (
                      <div className="text-[10px] text-blue-600 font-mono">پیگیری بعدی: {act.next_followup_date}</div>
                    )}
                  </div>
                ))}
                {activities.length === 0 && (
                  <p className="text-[11px] text-zinc-400">هنوز گزارشی ثبت نشده است.</p>
                )}
              </div>
              <form onSubmit={handleAddActivity} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-zinc-200/70">
                <select
                  value={actType}
                  onChange={(e) => setActType(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg"
                >
                  <option value="call">تماس تلفنی</option>
                  <option value="meeting">جلسه حضوری/آنلاین</option>
                  <option value="quote">ارسال پیش‌فاکتور</option>
                  <option value="followup">پیگیری</option>
                </select>
                <input
                  type="text"
                  required
                  placeholder="خلاصه مذاکره یا پیگیری *"
                  value={actSummary}
                  onChange={(e) => setActSummary(e.target.value)}
                  className="sm:col-span-2 px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-bold cursor-pointer"
                >
                  ثبت گزارش
                </button>
              </form>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
