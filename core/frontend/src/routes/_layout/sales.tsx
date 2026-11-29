import { createFileRoute } from "@tanstack/react-router"
import { SalesView } from "@/features/sales/SalesView"

export const Route = createFileRoute("/_layout/sales")({
  component: SalesView,
  head: () => ({
    meta: [
      {
        title: "فروش و مدیریت مشتریان (CRM) | مکرر",
      },
    ],
  }),
})
