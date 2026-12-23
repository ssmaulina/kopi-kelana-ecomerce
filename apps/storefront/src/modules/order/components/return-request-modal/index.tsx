"use client"

import { Dialog, Transition } from "@headlessui/react"
import { HttpTypes } from "@medusajs/types"
import { XMark } from "@medusajs/icons"
import { useState, useEffect, Fragment } from "react"
import { retrieveCustomer, updateCustomer } from "@lib/data/customer"

type ReturnRequestModalProps = {
  order: HttpTypes.StoreOrder
  isOpen: boolean
  close: () => void
}

const ReturnRequestModal = ({ order, isOpen, close }: ReturnRequestModalProps) => {
  const [selectedItems, setSelectedItems] = useState<Record<string, boolean>>({})
  const [reason, setReason] = useState("")
  const [bankAccount, setBankAccount] = useState("")
  const [customerData, setCustomerData] = useState<HttpTypes.StoreCustomer | null>(null)
  const [evidenceUrl, setEvidenceUrl] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    retrieveCustomer()
      .then((cust) => {
        if (cust) {
          setCustomerData(cust)
          const savedBank =
            ((cust.metadata as Record<string, unknown>)?.bank_account as string) ||
            ((order.metadata as Record<string, unknown>)?.bank_account as string) ||
            ""
          if (savedBank && !bankAccount) {
            setBankAccount(savedBank)
          }
        }
      })
      .catch(() => {})
  }, [isOpen])

  const paymentCollections = order.payment_collections ?? []
  const payments = paymentCollections.flatMap((pc) => pc.payments ?? pc.payment_sessions ?? [])
  const primaryPayment = payments[0]
  const providerId = primaryPayment?.provider_id ?? ""
  const isXendit = providerId.startsWith("pp_xendit")

  const handleToggleItem = (itemId: string) => {
    setSelectedItems((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const orderItems = order.items ?? []
    const chosenItems = orderItems.filter((item) => selectedItems[item.id])
    if (chosenItems.length === 0) {
      setError("Pilih minimal 1 produk untuk retur / komplain.")
      return
    }

    if (!reason.trim()) {
      setError("Alasan retur / komplain wajib diisi.")
      return
    }

    if (!isXendit && (!bankAccount || !bankAccount.trim())) {
      setError("Nomor Rekening / E-Wallet wajib diisi karena pesanan menggunakan metode pembayaran COD / Non-Xendit.")
      return
    }

    setSubmitting(true)
    try {
      // Otomatis simpan nomor rekening ke profil akun pelanggan agar retur berikutnya terisi otomatis
      if (bankAccount.trim() && customerData) {
        const existingBank = (customerData.metadata as Record<string, unknown>)?.bank_account as string
        if (existingBank !== bankAccount.trim()) {
          await updateCustomer({
            metadata: {
              ...(customerData.metadata || {}),
              bank_account: bankAccount.trim(),
            },
          }).catch(() => {})
        }
      }

      const backendUrl = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
      const publishableKey = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""
      const res = await fetch(`${backendUrl}/store/orders/${order.id}/return-request`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-publishable-api-key": publishableKey,
        },
        body: JSON.stringify({
          items: chosenItems.map((item) => ({
            id: item.id,
            title: item.product_title || item.title,
            quantity: item.quantity,
            variant_title: item.variant?.title,
            thumbnail: item.thumbnail,
          })),
          reason,
          bank_account: bankAccount,
          evidence_url: evidenceUrl,
        }),
      })

      const data = (await res.json()) as { message?: string }
      if (res.ok) {
        setSuccess(true)
        setTimeout(() => {
          setSuccess(false)
          close()
        }, 2000)
      } else {
        setError(data.message || "Gagal mengirim pengajuan retur.")
      }
    } catch (err: unknown) {
      const errMessage = err instanceof Error ? err.message : "Terjadi kesalahan jaringan."
      setError(errMessage)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={close}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/50" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-lg transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-xl transition-all">
                <div className="flex items-center justify-between pb-4 border-b">
                  <Dialog.Title as="h3" className="text-lg font-bold text-kelana-olive">
                    Pengajuan Retur / Komplain
                  </Dialog.Title>
                  <button onClick={close} className="text-ui-fg-subtle hover:text-ui-fg-base">
                    <XMark />
                  </button>
                </div>

                {success ? (
                  <div className="py-8 text-center">
                    <p className="text-green-600 font-semibold text-lg">Pengajuan berhasil dikirim!</p>
                    <p className="text-small text-ui-fg-subtle mt-1">Admin akan segera memproses retur/komplain pesanan Anda.</p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                    <div>
                      <label className="text-xs font-semibold uppercase tracking-wider text-ui-fg-subtle block mb-2">
                        Pilih Item Produk yang Dikomplain/Diretur
                      </label>
                      <div className="max-h-48 overflow-y-auto border rounded-xl p-2 space-y-2 divide-y">
                        {(order.items ?? []).map((item) => (
                          <div key={item.id} className="flex items-center gap-3 pt-2 first:pt-0">
                            <input
                              type="checkbox"
                              checked={!!selectedItems[item.id]}
                              onChange={() => handleToggleItem(item.id)}
                              className="h-4 w-4 rounded border-ui-border-base text-kelana-olive focus:ring-kelana-olive"
                            />
                            <div className="flex-1 text-sm font-medium text-kelana-ink">
                              {item.product_title || item.title} {item.variant?.title ? `(${item.variant.title})` : ""}
                              <div className="text-xs text-ui-fg-subtle">Jumlah: {item.quantity}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold uppercase tracking-wider text-ui-fg-subtle block mb-1">
                        Alasan Retur / Komplain
                      </label>
                      <textarea
                        rows={3}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Jelaskan kendala atau kerusakan produk..."
                        className="w-full rounded-xl border border-ui-border-base p-3 text-sm focus:border-kelana-olive focus:outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold uppercase tracking-wider text-ui-fg-subtle block mb-1">
                        Nomor Rekening / E-Wallet Tujuan Pengembalian Dana
                        {!isXendit && <span className="text-red-500 ml-1">* (Wajib untuk COD / Non-Xendit)</span>}
                      </label>
                      <input
                        type="text"
                        value={bankAccount}
                        onChange={(e) => setBankAccount(e.target.value)}
                        placeholder="Contoh: BCA 1234567890 a.n Nama atau DANA 08123456789"
                        className="w-full rounded-xl border border-ui-border-base p-3 text-sm focus:border-kelana-olive focus:outline-none"
                        required={!isXendit}
                      />
                      {!isXendit && (
                        <p className="text-2xs text-amber-600 mt-1">
                          Metode pembayaran Anda terdeteksi non-Xendit/COD, rekening/e-wallet wajib diisi agar admin dapat melakukan transfer dana refund.
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="text-xs font-semibold uppercase tracking-wider text-ui-fg-subtle block mb-1">
                        Link Bukti Foto / Video (Google Drive / Foto) <span className="text-ui-fg-muted font-normal">(Opsional)</span>
                      </label>
                      <input
                        type="text"
                        value={evidenceUrl}
                        onChange={(e) => setEvidenceUrl(e.target.value)}
                        placeholder="Contoh: https://drive.google.com/... atau link foto kerusakan"
                        className="w-full rounded-xl border border-ui-border-base p-3 text-sm focus:border-kelana-olive focus:outline-none"
                      />
                    </div>

                    {error && (
                      <div className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                        {error}
                      </div>
                    )}

                    <div className="flex justify-end gap-3 pt-4 border-t">
                      <button
                        type="button"
                        onClick={close}
                        className="rounded-full px-5 py-2.5 text-sm font-semibold border border-ui-border-base text-ui-fg-base hover:bg-gray-50"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="rounded-full bg-kelana-olive px-6 py-2.5 text-sm font-semibold text-white hover:bg-kelana-olive-dark disabled:opacity-50"
                      >
                        {submitting ? "Mengirim..." : "Kirim Pengajuan"}
                      </button>
                    </div>
                  </form>
                )}
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  )
}

export default ReturnRequestModal
