import React, { useEffect, useState } from "react"
import {
  FileCheck2,
  Plus,
  RefreshCw,
  Building2,
  Trash2,
  Calendar,
  CheckCircle2,
  Clock,
} from "lucide-react"
import { DataTable, type Column } from "@/components/ui/DataTable"
import { Modal } from "@/components/ui/Modal"
import { JalaliDatePicker } from "@/components/ui/JalaliDatePicker"
import { api } from "@/services/api"
import { toast } from "sonner"

const CONTRACT_STATUS_MAP: Record<string, { label: string; cls: string }> = {
  draft: { label: "پیش‌نویس", cls: "bg-zinc-100 text-zinc-700 border-zinc-200" },
  sent: { label: "ارسال‌شده به مشتری", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  signed: { label: "امضاشده", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  active: { label: "فعال / در حال اجرا", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  expired: { label: "منقضی‌شده", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  cancelled: { label: "لغوشده", cls: "bg-rose-50 text-rose-700 border-rose-200" },
}

export const ContractsView: React.FC = () => {
  const [contracts, setContracts] = useState<any[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState("all")

  // Create Contract modal
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [contractNumber, setContractNumber] = useState("")
  const [title, setTitle] = useState("")
  const [customerId, setCustomerId] = useState("")
  const [amount, setAmount] = useState("")
  const [status, setStatus] = useState("draft")
  const [startDate, setStartDate] = useState("۱۴۰۵/۰۴/۰۱")
  const [endDate, setEndDate] = useState("۱۴۰۶/۰۴/۰۱")
  const [notes, setNotes] = useState("")

  const loadData = async () => {
    try {
      setLoading(true)
      const [cList, custList] = await Promise.all([
        api.sales.listContracts(),
        api.sales.listCustomers(),
      ])
      setContracts(cList || [])
      setCustomers(custList || [])
    } catch {
      toast.error("خطا در بارگذاری فهرست قراردادها")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      toast.error("عنوان قرارداد الزامی است.")
      return
    }
    const cust = customers.find((c) => c.id === customerId)
    try {
      await api.sales.createContract({
        contract_number: contractNumber.trim(),
        title: title.trim(),
        customer_id: customerId,
        customer_name: cust ? cust.company || cust.name : "",
        amount: Number(amount) || 0,
        status,
        start_date: startDate,
        end_date: endDate,
        notes: notes.trim(),
      })
      toast.success("قرارداد جدید با موفقیت ثبت شد.")
      setIsModalOpen(false)
      setContractNumber("")
      setTitle("")
      setAmount("")
      setNotes("")
      loadData()
    } catch {
      toast.error("خطا در ثبت قرارداد")
    }
  }

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      await api.sales.updateContract(id, { status: newStatus })
      toast.success("وضعیت قرارداد بروزرسانی شد.")
      loadData()
    } catch {
      toast.error("خطا در بروزرسانی وضعیت قرارداد")
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("آیا از حذف این قرارداد اطمینان دارید؟")) return
    try {
      await api.sales.deleteContract(id)
      toast.success("قرارداد حذف شد.")
      loadData()
    } catch {
      toast.error("خطا در حذف قرارداد")
    }
  }

  const filtered = contracts.filter((c) => statusFilter === "all" || c.status === statusFilter)
  const activeCount = contracts.filter((c) => c.status === "signed" || c.status === "active").length
  const activeValue = contracts
    .filter((c) => c.status === "signed" || c.status === "active")
    .reduce((acc, c) => acc + (c.amount || 0), 0)

  const columns: Column<any>[] = [
    {
      header: "شماره قرارداد",
      cell: (row) => <span className="font-mono text-xs font-bold text-orange-600">{row.contract_number}</span>,
    },
    {
      header: "عنوان قرارداد",
      cell: (row) => (
        <div>
          <span className="font-bold text-xs text-zinc-900 block">{row.title}</span>
          {row.customer_name && (
            <span className="text-[11px] text-zinc-500 flex items-center gap-1 mt-0.5">
              <Building2 className="w-3 h-3 text-zinc-400" />
              {row.customer_name}
            </span>
          )}
        </div>
      ),
    },
    {
      header: "مبلغ (ریال)",
      cell: (row) => <span className="font-mono text-xs font-bold text-zinc-800">{(row.amount || 0).toLocaleString()}</span>,
    },
    {
      header: "بازه زمانی",
      cell: (row) => (
        <span className="font-mono text-[11px] text-zinc-600 flex items-center gap-1">
          <Calendar className="w-3 h-3 text-zinc-400" />
          {row.start_date} تا {row.end_date}
        </span>
      ),
    },
    {
      header: "وضعیت",
      cell: (row) => {
        const st = CONTRACT_STATUS_MAP[row.status] || CONTRACT_STATUS_MAP.draft
        return (
          <select
            value={row.status}
            onChange={(e) => handleStatusChange(row.id, e.target.value)}
            className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${st.cls}`}
          >
            {Object.entries(CONTRACT_STATUS_MAP).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        )
      },
    },
    {
      header: "حذف",
      cell: (row) => (
        <button
          onClick={() => handleDelete(row.id)}
          className="p-2 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
          title="حذف قرارداد"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      ),
      className: "w-16 text-center",
    },
  ]

  return (
    <div className="space-y-5" dir="rtl">
      <div className="bg-white rounded-2xl border border-zinc-200/90 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#062434] text-white flex items-center justify-center">
              <FileCheck2 className="w-5 h-5 text-orange-400" />
            </span>
            <h1 className="text-base sm:text-lg font-black text-zinc-900">
              مدیریت قراردادها و پیش‌فاکتورهای فروش
            </h1>
            <span className="px-2.5 py-0.5 rounded-full font-bold text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200">
              فعال
            </span>
          </div>
          <p className="text-xs text-zinc-500">
            ثبت شماره قرارداد، پیگیری وضعیت امضا، تاریخ اعتبار و ارتباط مستقیم با پرونده مشتریان
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl font-medium cursor-pointer"
          >
            <option value="all">همه وضعیت‌ها</option>
            {Object.entries(CONTRACT_STATUS_MAP).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>

          <button
            onClick={loadData}
            className="p-2 text-zinc-500 hover:text-zinc-800 border border-zinc-200 rounded-xl cursor-pointer"
            title="بروزرسانی"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-orange-600" : ""}`} />
          </button>

          <button
            onClick={() => setIsModalOpen(true)}
            className="h-9 px-4 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>ثبت قرارداد جدید</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-zinc-200/90 p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 font-semibold">
            <span>کل قراردادهای ثبت‌شده</span>
            <FileCheck2 className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-zinc-900 font-mono mt-2">{contracts.length}</div>
        </div>
        <div className="bg-white rounded-2xl border border-zinc-200/90 p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 font-semibold">
            <span>قراردادهای فعال و امضاشده</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700 font-mono mt-2">{activeCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-zinc-200/90 p-4 shadow-xs">
          <div className="flex items-center justify-between text-[11px] text-zinc-400 font-semibold">
            <span>ارزش قراردادهای فعال (ریال)</span>
            <Clock className="w-4 h-4 text-orange-600" />
          </div>
          <div className="text-lg sm:text-xl font-black text-zinc-900 font-mono mt-2 truncate">
            {activeValue.toLocaleString()}
          </div>
        </div>
      </div>

      <DataTable columns={columns} data={filtered} />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="ثبت قرارداد یا پیش‌فاکتور جدید"
        maxWidth="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4 text-right" dir="rtl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">شماره قرارداد (اختیاری)</label>
              <input
                type="text"
                dir="ltr"
                value={contractNumber}
                onChange={(e) => setContractNumber(e.target.value)}
                placeholder="خودکار یا مثال: MOK-1405-01"
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl font-mono text-left"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">عنوان قرارداد *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: قرارداد تامین سالانه مواد پلیمری"
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">مشتری مرتبط</label>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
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
              <label className="block text-xs font-bold text-zinc-700 mb-1">مبلغ کل (ریال)</label>
              <input
                type="number"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 mb-1">وضعیت قرارداد</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl"
              >
                {Object.entries(CONTRACT_STATUS_MAP).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <JalaliDatePicker label="تاریخ شروع" value={startDate} onChange={setStartDate} />
            <JalaliDatePicker label="تاریخ پایان" value={endDate} onChange={setEndDate} />
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-700 mb-1">شرایط پرداخت و توضیحات</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-xl"
            />
          </div>

          <div className="pt-3 border-t border-zinc-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 rounded-xl cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 rounded-xl cursor-pointer"
            >
              ثبت قرارداد
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
