import axios, { type AxiosRequestConfig } from "axios"

export const getApiBaseUrl = (): string => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/+$/, "")
  }
  if (typeof window !== "undefined") {
    if (window.location.hostname.includes("onrender.com")) {
      return "https://mokarrar-backend.onrender.com"
    }
  }
  return "http://localhost:8000"
}

const BASE_URL = getApiBaseUrl()

export const apiClient = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
})

// Attach Bearer token to all requests if present
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token")
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle response errors & 401 unauthorized
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      if (!window.location.pathname.includes("/login")) {
        localStorage.removeItem("access_token")
        window.location.href = "/login"
      }
    }
    return Promise.reject(error)
  }
)

// ==========================================
// API DOMAIN CLIENTS
// ==========================================

export const api = {
  // Tasks (Plane Proxy)
  tasks: {
    list: async (params?: { state?: string; search?: string; location?: string }) => {
      const res = await apiClient.get("/tasks/", { params })
      return res.data
    },
    get: async (id: string) => {
      const res = await apiClient.get(`/tasks/${id}`)
      return res.data
    },
    create: async (data: {
      title: string
      description?: string
      priority?: string
      state?: string
      assignee_name?: string
      assignee_id?: string
      follower_name?: string
      follower_id?: string
      location?: string
      due_date?: string
      tags?: string[]
    }) => {
      const res = await apiClient.post("/tasks/", data)
      return res.data
    },
    update: async (id: string, updates: Record<string, any>) => {
      const res = await apiClient.patch(`/tasks/${id}`, updates)
      return res.data
    },
    delete: async (id: string, permanent: boolean = false) => {
      const res = await apiClient.delete(`/tasks/${id}`, { params: { permanent } })
      return res.data
    },
    restore: async (id: string) => {
      const res = await apiClient.post(`/tasks/${id}/restore`)
      return res.data
    },
    requestExtension: async (id: string, data: { requested_due_date: string; reason?: string }) => {
      const res = await apiClient.post(`/tasks/${id}/request-extension`, data)
      return res.data
    },
    reviewExtension: async (id: string, action: "approve" | "reject") => {
      const res = await apiClient.post(`/tasks/${id}/review-extension`, { action })
      return res.data
    },
    getTrash: async () => {
      const res = await apiClient.get("/tasks/trash")
      return res.data
    },
    getStates: async () => {
      const res = await apiClient.get("/tasks/states")
      return res.data
    },
    getMembers: async () => {
      const res = await apiClient.get("/tasks/members")
      return res.data
    },
    getSummary: async () => {
      const res = await apiClient.get("/tasks/stats/summary")
      return res.data
    },
    addComment: async (taskId: string, content: string) => {
      const res = await apiClient.post(`/tasks/${taskId}/comments`, { content })
      return res.data
    },
  },

  // Procurement (Phase 2)
  procurement: {
    list: async (status?: string) => {
      const res = await apiClient.get("/procurement/requests", { params: { status } })
      return res.data
    },
    get: async (id: string) => {
      const res = await apiClient.get(`/procurement/requests/${id}`)
      return res.data
    },
    create: async (data: {
      title: string
      department: string
      priority: string
      justification: string
      items: Array<{
        item_name: string
        quantity: number
        unit: string
        estimated_unit_price: number
        part_number?: string
      }>
    }) => {
      const res = await apiClient.post("/procurement/requests", data)
      return res.data
    },
    approve: async (id: string, comment?: string) => {
      const res = await apiClient.post(`/procurement/requests/${id}/approve`, { comment })
      return res.data
    },
    reject: async (id: string, comment?: string) => {
      const res = await apiClient.post(`/procurement/requests/${id}/reject`, { comment })
      return res.data
    },
    markPaid: async (id: string) => {
      const res = await apiClient.post(`/procurement/requests/${id}/mark-paid`)
      return res.data
    },
  },

  // Inventory (Phase 3 InvenTree Proxy)
  inventory: {
    listParts: async (search?: string) => {
      const res = await apiClient.get("/inventory/parts", { params: { search } })
      return res.data
    },
    listTransactions: async () => {
      const res = await apiClient.get("/inventory/transactions")
      return res.data
    },
    stockIn: async (data: {
      part_id: string
      quantity: number
      batch?: string
      receiver?: string
      location?: string
      notes?: string
    }) => {
      const res = await apiClient.post("/inventory/stock-in", data)
      return res.data
    },
    stockOut: async (data: {
      part_id: string
      quantity: number
      requester?: string
      notes?: string
    }) => {
      const res = await apiClient.post("/inventory/stock-out", data)
      return res.data
    },
    getKpis: async () => {
      const res = await apiClient.get("/inventory/stats/kpi")
      return res.data
    },
    getImportTemplate: async () => {
      const res = await apiClient.get("/inventory/import-template")
      return res.data
    },
    importParts: async (items: Array<Record<string, any>>) => {
      const res = await apiClient.post("/inventory/import", { items })
      return res.data
    },
  },

  // Sales & CRM (Active Module)
  sales: {
    listCustomers: async (params?: { search?: string; status?: string }) => {
      const res = await apiClient.get("/sales/customers", { params })
      return res.data
    },
    createCustomer: async (data: Record<string, any>) => {
      const res = await apiClient.post("/sales/customers", data)
      return res.data
    },
    updateCustomer: async (id: string, updates: Record<string, any>) => {
      const res = await apiClient.patch(`/sales/customers/${id}`, updates)
      return res.data
    },
    deleteCustomer: async (id: string) => {
      const res = await apiClient.delete(`/sales/customers/${id}`)
      return res.data
    },
    listDeals: async (stage?: string) => {
      const res = await apiClient.get("/sales/deals", { params: stage ? { stage } : undefined })
      return res.data
    },
    createDeal: async (data: Record<string, any>) => {
      const res = await apiClient.post("/sales/deals", data)
      return res.data
    },
    updateDeal: async (id: string, updates: Record<string, any>) => {
      const res = await apiClient.patch(`/sales/deals/${id}`, updates)
      return res.data
    },
    deleteDeal: async (id: string) => {
      const res = await apiClient.delete(`/sales/deals/${id}`)
      return res.data
    },
    getKpis: async () => {
      const res = await apiClient.get("/sales/stats/kpi")
      return res.data
    },
    listContacts: async (customerId: string) => {
      const res = await apiClient.get(`/sales/customers/${customerId}/contacts`)
      return res.data
    },
    createContact: async (customerId: string, data: Record<string, any>) => {
      const res = await apiClient.post(`/sales/customers/${customerId}/contacts`, data)
      return res.data
    },
    deleteContact: async (contactId: string) => {
      const res = await apiClient.delete(`/sales/contacts/${contactId}`)
      return res.data
    },
    listActivities: async (customerId: string) => {
      const res = await apiClient.get(`/sales/customers/${customerId}/activities`)
      return res.data
    },
    createActivity: async (customerId: string, data: Record<string, any>) => {
      const res = await apiClient.post(`/sales/customers/${customerId}/activities`, data)
      return res.data
    },
    listContracts: async (status?: string) => {
      const res = await apiClient.get("/sales/contracts", { params: status ? { status } : undefined })
      return res.data
    },
    createContract: async (data: Record<string, any>) => {
      const res = await apiClient.post("/sales/contracts", data)
      return res.data
    },
    updateContract: async (id: string, updates: Record<string, any>) => {
      const res = await apiClient.patch(`/sales/contracts/${id}`, updates)
      return res.data
    },
    deleteContract: async (id: string) => {
      const res = await apiClient.delete(`/sales/contracts/${id}`)
      return res.data
    },
    checkReorderReminders: async () => {
      const res = await apiClient.post("/sales/reorder-reminders/check")
      return res.data
    },
  },

  // Dashboard Executive KPIs
  dashboard: {
    getKpis: async () => {
      const res = await apiClient.get("/dashboard/kpis")
      return res.data
    },
  },

  // User & Permission Management (RBAC)
  users: {
    list: async (skip: number = 0, limit: number = 100) => {
      const res = await apiClient.get("/users/", { params: { skip, limit } })
      return res.data
    },
    getRolesMetadata: async () => {
      const res = await apiClient.get("/users/roles/metadata")
      return res.data
    },
    create: async (data: {
      email: string
      full_name?: string
      phone_number?: string
      bale_chat_id?: string
      password: string
      role?: string
      location?: string
      avatar_id?: string | null
      permissions?: string
      is_active?: boolean
      is_superuser?: boolean
    }) => {
      const res = await apiClient.post("/users/", data)
      return res.data
    },
    update: async (userId: string, data: Record<string, any>) => {
      const res = await apiClient.patch(`/users/${userId}`, data)
      return res.data
    },
    delete: async (userId: string) => {
      const res = await apiClient.delete(`/users/${userId}`)
      return res.data
    },
    updatePasswordMe: async (currentPassword: string, newPassword: string) => {
      const res = await apiClient.patch("/users/me/password", {
        current_password: currentPassword,
        new_password: newPassword,
      })
      return res.data
    },
  },

  // File Exports Helper
  exports: {
    downloadTasksExcel: () => downloadFile("/exports/tasks/excel", "mokarrar_tasks.xlsx"),
    downloadTasksDocx: () => downloadFile("/exports/tasks/docx", "mokarrar_tasks_report.docx"),
    downloadProcurementExcel: () => downloadFile("/exports/procurement/excel", "mokarrar_procurement.xlsx"),
    downloadInventoryExcel: () => downloadFile("/exports/inventory/excel", "mokarrar_inventory.xlsx"),
  },
}

async function downloadFile(endpoint: string, defaultFilename: string) {
  try {
    const res = await apiClient.get(endpoint, { responseType: "blob" })
    const url = window.URL.createObjectURL(new Blob([res.data]))
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", defaultFilename)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  } catch (err) {
    console.error("Export download failed:", err)
    alert("خطا در دانلود فایل خروجی. لطفا مجددا تلاش فرمایید.")
  }
}
