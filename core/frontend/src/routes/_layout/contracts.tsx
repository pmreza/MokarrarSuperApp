import { createFileRoute } from "@tanstack/react-router"
import { ContractsView } from "@/features/sales/ContractsView"

export const Route = createFileRoute("/_layout/contracts")({
  component: ContractsView,
  head: () => ({
    meta: [
      {
        title: "مدیریت قراردادهای فروش | مکرر",
      },
    ],
  }),
})
