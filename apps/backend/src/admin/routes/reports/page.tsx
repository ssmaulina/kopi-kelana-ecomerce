import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Button, Input, toast } from "@medusajs/ui"
import React, { useEffect, useState } from "react"

type ReportData = {
  summary: {
    totalOrders: number
    completedOrders: number
    pendingOrders: number
    canceledOrders: number
    totalRevenue: number
    totalVariants: number
    totalStock: number
    lowStockCount: number
  }
  sales: {
    id: string
    display_id: string | number
    date: string
    email: string
    status: string
    items_count: number
    total: number
  }[]
  inventory: {
    product: string
    variant: string
    sku: string
    available_stock: number
  }[]
}

function formatRupiah(num: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num || 0)
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number) =>
    `"${String(val ?? "").replace(/"/g, '""')}"`
  const csv = [
    headers.map(escapeCell).join(","),
    ...rows.map((r) => r.map(escapeCell).join(",")),
  ].join("\n")

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.setAttribute("download", filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const ReportsPage = () => {
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [tab, setTab] = useState<"sales" | "inventory">("sales")
  const [data, setData] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(false)

  // State filter stok inventaris
  const [stockFilter, setStockFilter] = useState<"all" | "safe" | "low" | "out">("all")
  const [lowStockLimit, setLowStockLimit] = useState<number>(15)
  const [inventorySearch, setInventorySearch] = useState("")

  const fetchReport = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (startDate) params.set("startDate", startDate)
      if (endDate) params.set("endDate", endDate)
      const res = await fetch(`/admin/reports?${params.toString()}`)
      if (!res.ok) {
        toast.error("Gagal memuat data laporan")
        return
      }
      setData(await res.json())
    } catch {
      toast.error("Terjadi kesalahan saat memuat laporan")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReport()
  }, [])

  const enrichedInventory = (data?.inventory || []).map((item) => {
    const qty = Number(item.available_stock) || 0
    const stockStatus: "safe" | "low" | "out" =
      qty <= 0 ? "out" : qty <= lowStockLimit ? "low" : "safe"
    return { ...item, qty, stockStatus }
  })

  const filteredInventory = enrichedInventory.filter((item) => {
    if (stockFilter !== "all" && item.stockStatus !== stockFilter) return false
    if (inventorySearch.trim()) {
      const q = inventorySearch.toLowerCase()
      return (
        (item.product || "").toLowerCase().includes(q) ||
        (item.variant || "").toLowerCase().includes(q) ||
        (item.sku || "").toLowerCase().includes(q)
      )
    }
    return true
  })

  const inventoryCounts = {
    all: enrichedInventory.length,
    safe: enrichedInventory.filter((i) => i.stockStatus === "safe").length,
    low: enrichedInventory.filter((i) => i.stockStatus === "low").length,
    out: enrichedInventory.filter((i) => i.stockStatus === "out").length,
  }

  const handleExportCsv = () => {
    if (!data) return
    if (tab === "sales") {
      downloadCsv(
        `laporan-penjualan-${startDate || "semua"}-${endDate || "sekarang"}.csv`,
        ["Order ID", "Tanggal", "Email Pelanggan", "Status", "Jumlah Item", "Total (IDR)"],
        data.sales.map((s) => [
          `#${s.display_id}`,
          s.date,
          s.email,
          s.status,
          s.items_count,
          s.total,
        ])
      )
      toast.success("CSV Laporan Penjualan berhasil diunduh")
    } else {
      downloadCsv(
        `laporan-inventaris-${stockFilter}-${new Date().toISOString().slice(0, 10)}.csv`,
        ["Produk", "Varian", "SKU", "Stok Tersedia", "Status Stok"],
        filteredInventory.map((i) => [
          i.product,
          i.variant,
          i.sku,
          i.available_stock,
          i.stockStatus === "out"
            ? "Habis"
            : i.stockStatus === "low"
            ? "Menipis / Tidak Aman"
            : "Aman",
        ])
      )
      toast.success("CSV Laporan Inventaris berhasil diunduh")
    }
  }

  const s = data?.summary

  return (
    <Container className="divide-y p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
        <div>
          <Heading level="h1">Reports & Analytics</Heading>
          <p className="text-ui-fg-subtle text-small-regular mt-1">
            Rekap penjualan, stok inventaris, status after-sales/pembatalan, dan ekspor CSV.
          </p>
        </div>
        <Button onClick={handleExportCsv} disabled={!data}>
          Ekspor CSV ({tab === "sales" ? "Penjualan" : "Inventaris"})
        </Button>
      </div>

      <div className="flex flex-wrap items-end gap-3 py-4">
        <div>
          <label className="mb-1 block text-xs text-ui-fg-subtle">Dari Tanggal</label>
          <Input
            type="date"
            value={startDate}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setStartDate(e.target.value)
            }
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-ui-fg-subtle">Sampai Tanggal</label>
          <Input
            type="date"
            value={endDate}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setEndDate(e.target.value)
            }
          />
        </div>
        <Button variant="secondary" onClick={fetchReport} isLoading={loading}>
          Terapkan Filter
        </Button>
        {(startDate || endDate) && (
          <Button
            variant="transparent"
            onClick={() => {
              setStartDate("")
              setEndDate("")
            }}
          >
            Reset
          </Button>
        )}
      </div>

      {s && (
        <div className="grid grid-cols-2 gap-4 py-5 md:grid-cols-4">
          <div className="rounded-lg border p-4">
            <div className="text-xs text-ui-fg-subtle">Total Pendapatan</div>
            <div className="mt-1 text-lg font-bold">{formatRupiah(s.totalRevenue)}</div>
            <div className="mt-1 text-xs text-ui-fg-subtle">
              Dari {s.totalOrders - s.canceledOrders} pesanan aktif
            </div>
          </div>
          <div className="rounded-lg border p-4">
            <div className="text-xs text-ui-fg-subtle">Pesanan Selesai / Proses</div>
            <div className="mt-1 text-lg font-bold">
              {s.completedOrders} / {s.pendingOrders}
            </div>
            <div className="mt-1 text-xs text-ui-fg-subtle">
              Total {s.totalOrders} transaksi
            </div>
          </div>
          <div className="rounded-lg border p-4">
            <div className="text-xs text-ui-fg-subtle">After-Sales / Dibatalkan</div>
            <div className="mt-1 text-lg font-bold">{s.canceledOrders} Pesanan</div>
            <div className="mt-1 text-xs text-ui-fg-subtle">
              Status canceled / retur
            </div>
          </div>
          <div className="rounded-lg border p-4">
            <div className="text-xs text-ui-fg-subtle">Total Stok Tersedia</div>
            <div className="mt-1 text-lg font-bold">{s.totalStock} Unit</div>
            <div className="mt-1 text-xs text-ui-fg-subtle">
              {inventoryCounts.low} varian stok menipis (&le; {lowStockLimit})
            </div>
          </div>
        </div>
      )}

      <div className="pt-5 space-y-4">
        <div className="flex gap-2">
          <Button
            size="small"
            variant={tab === "sales" ? "primary" : "secondary"}
            onClick={() => setTab("sales")}
          >
            Laporan Penjualan ({data?.sales.length || 0})
          </Button>
          <Button
            size="small"
            variant={tab === "inventory" ? "primary" : "secondary"}
            onClick={() => setTab("inventory")}
          >
            Laporan Inventaris ({data?.inventory.length || 0})
          </Button>
        </div>

        {tab === "sales" ? (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-ui-bg-subtle">
                <tr>
                  <th className="p-3">Order</th>
                  <th className="p-3">Tanggal</th>
                  <th className="p-3">Pelanggan</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Item</th>
                  <th className="p-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(data?.sales || []).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-ui-fg-subtle">
                      Tidak ada transaksi pada rentang tanggal ini.
                    </td>
                  </tr>
                                ) : (
                  data!.sales.map((row) => (
                    <tr key={row.id}>
                      <td className="p-3 font-medium">#{row.display_id}</td>
                      <td className="p-3">{row.date}</td>
                      <td className="p-3">{row.email}</td>
                      <td className="p-3 uppercase">{row.status}</td>
                      <td className="p-3">{row.items_count}</td>
                      <td className="p-3 text-right font-semibold">
                        {formatRupiah(row.total)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Bar Filter Stok Aman vs Menipis */}
            <div className="flex flex-col gap-3 rounded-lg border bg-ui-bg-subtle p-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="small"
                  variant={stockFilter === "all" ? "primary" : "secondary"}
                  onClick={() => setStockFilter("all")}
                >
                  Semua ({inventoryCounts.all})
                </Button>
                <Button
                  size="small"
                  variant={stockFilter === "safe" ? "primary" : "secondary"}
                  onClick={() => setStockFilter("safe")}
                >
                  Aman ({inventoryCounts.safe})
                </Button>
                <Button
                  size="small"
                  variant={stockFilter === "low" ? "primary" : "secondary"}
                  onClick={() => setStockFilter("low")}
                >
                  Menipis / Tidak Aman ({inventoryCounts.low})
                </Button>
                <Button
                  size="small"
                  variant={stockFilter === "out" ? "primary" : "secondary"}
                  onClick={() => setStockFilter("out")}
                >
                  Habis ({inventoryCounts.out})
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs text-ui-fg-subtle">
                  <span>Batas Menipis:</span>
                  <input
                    type="number"
                    min={1}
                    value={lowStockLimit}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setLowStockLimit(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-16 rounded border bg-ui-bg-base px-2 py-1 text-xs text-ui-fg-base"
                  />
                </div>
                <input
                  type="search"
                  placeholder="Cari produk / varian / SKU..."
                  value={inventorySearch}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setInventorySearch(e.target.value)
                  }
                  className="rounded border bg-ui-bg-base px-3 py-1 text-xs text-ui-fg-base"
                />
              </div>
            </div>

            {/* Tabel Inventaris Terfilter */}
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-ui-bg-subtle">
                  <tr>
                    <th className="p-3">Produk</th>
                    <th className="p-3">Varian</th>
                    <th className="p-3">SKU</th>
                    <th className="p-3 text-right">Stok Tersedia</th>
                    <th className="p-3">Status Stok</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredInventory.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-ui-fg-subtle">
                        Tidak ada produk pada kategori filter stok ini.
                      </td>
                    </tr>
                  ) : (
                    filteredInventory.map((row, idx) => (
                      <tr key={`${row.product}-${row.variant}-${idx}`}>
                        <td className="p-3 font-medium">{row.product}</td>
                        <td className="p-3">{row.variant}</td>
                        <td className="p-3 font-mono">{row.sku || "-"}</td>
                        <td className="p-3 text-right font-semibold">
                          {row.available_stock}
                        </td>
                        <td className="p-3">
                          {row.stockStatus === "out" ? (
                            <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
                              Habis (0)
                            </span>
                          ) : row.stockStatus === "low" ? (
                            <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                              Menipis / Tidak Aman
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                              Aman
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Reports & Analytics",
})

export default ReportsPage
