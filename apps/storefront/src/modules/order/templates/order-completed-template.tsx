import { Heading } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Items from "@modules/order/components/items"
import OrderDetails from "@modules/order/components/order-details"
import OrderSummary from "@modules/order/components/order-summary"
import PaymentDetails from "@modules/order/components/payment-details"
import ShippingDetails from "@modules/order/components/shipping-details"
import { HttpTypes } from "@medusajs/types"

type OrderCompletedTemplateProps = {
  order: HttpTypes.StoreOrder
}

const card =
  "rounded-3xl border border-ui-border-base bg-white p-6 small:p-8 shadow-xs"
const label = "text-xs font-semibold uppercase tracking-widest text-kelana-ink"

export default function OrderCompletedTemplate({
  order,
}: OrderCompletedTemplateProps) {
  const metadata = (order.metadata as Record<string, unknown>) || {}
  const paymentCollections = order.payment_collections || []
  const payments = paymentCollections.flatMap((pc) => pc.payments || [])
  const paymentSessions = paymentCollections.flatMap(
    (pc) => pc.payment_sessions || []
  )
  const firstPayment = payments[0] || paymentSessions[0]
  const providerId = firstPayment?.provider_id || ""
  const paymentData = (firstPayment?.data as Record<string, unknown>) || {}

  const xenditInvoiceUrl =
    (paymentData.invoice_url as string) ||
    (paymentData.url as string) ||
    (metadata.xendit_invoice_url as string) ||
    ""

  const isXendit =
    providerId.includes("xendit") || Boolean(xenditInvoiceUrl)

  const paymentStatus = (order.payment_status || "").toLowerCase()
  const isPaid =
    paymentStatus === "captured" ||
    paymentStatus === "authorized" ||
    paymentStatus === "paid" ||
    metadata.xendit_payment_status === "PAID" ||
    paymentData.status === "PAID" ||
    paymentData.status === "SETTLED"

  const needsPayment = isXendit && !isPaid

  return (
    <div className="py-8 small:py-12 min-h-[calc(100vh-64px)]">
      <div
        className="content-container max-w-5xl"
        data-testid="order-complete-container"
      >
        {/* Header Status Pesanan */}
        <div className="flex flex-col items-center gap-y-3 pb-8 text-center">
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-full text-white ${
              needsPayment ? "bg-amber-600" : "bg-kelana-olive"
            }`}
          >
            {needsPayment ? (
              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
            ) : (
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            )}
          </div>

          <Heading
            level="h1"
            className="text-3xl font-bold text-kelana-ink small:text-5xl"
          >
            {needsPayment ? "Selesaikan Pembayaran" : "Terima kasih!"}
          </Heading>

          <p className="max-w-lg text-sm small:text-base text-ui-fg-subtle">
            {needsPayment
              ? "Pesananmu sudah tercatat dan menunggu pembayaran. Segera selesaikan pembayaran melalui Invoice Xendit agar pesanan dapat langsung kami proses."
              : "Pesananmu sudah kami terima. Simpan nomor pesananmu, dan cek rinciannya di bawah."}
          </p>
        </div>

        {/* Banner & Tombol Bayar Xendit */}
        {needsPayment && (
          <div className="mb-8 rounded-3xl border border-amber-300 bg-amber-50 p-6 small:p-7 flex flex-col gap-4 small:flex-row small:items-center small:justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                Menunggu Pembayaran • Xendit
              </div>
              <p className="text-sm text-amber-950 font-medium pt-1">
                Klik tombol di samping untuk membuka halaman pembayaran resmi Xendit (Virtual Account, QRIS, E-Wallet, atau Kartu).
              </p>
            </div>

            {xenditInvoiceUrl ? (
              <a
                href={xenditInvoiceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-amber-600 px-8 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-amber-700"
              >
                Bayar Sekarang (Invoice Xendit) →
              </a>
            ) : (
              <LocalizedClientLink
                href={`/account/orders/details/${order.id}`}
                className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-amber-600 px-8 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-amber-700"
              >
                Lanjutkan Pembayaran →
              </LocalizedClientLink>
            )}
          </div>
        )}

        {/* Kartu Nomor Pesanan, Tanggal, Email */}
        <OrderDetails order={order} />

        {/* Grid 2 Kolom Seimbang */}
        <div className="mt-6 grid grid-cols-1 gap-6 small:grid-cols-[1fr_380px] small:items-start">
          {/* Kolom Kiri: Produk & Pengiriman */}
          <div className="flex flex-col gap-6">
            <section className={card}>
              <h2 className={label}>Produk yang dipesan</h2>
              <div className="mt-3">
                <Items order={order} />
              </div>
            </section>

            <section className={card}>
              <ShippingDetails order={order} />
            </section>
          </div>

          {/* Kolom Kanan: Ringkasan & Pembayaran */}
          <div className="flex flex-col gap-6">
            <section className={card}>
              <OrderSummary order={order} />
            </section>

            <section className={card}>
              <PaymentDetails order={order} isPaid={isPaid} />
            </section>
          </div>
        </div>

        {/* Tombol Navigasi Bawah */}
        <div className="mt-10 flex flex-col items-center justify-center gap-3 small:flex-row">
          <LocalizedClientLink
            href={`/account/orders/details/${order.id}`}
            className="flex h-12 items-center justify-center rounded-full bg-kelana-olive px-8 text-sm font-semibold text-white transition-colors hover:bg-kelana-olive-dark"
          >
            Lihat detail pesananku
          </LocalizedClientLink>
          <LocalizedClientLink
            href="/store"
            className="flex h-12 items-center justify-center rounded-full border border-ui-border-base bg-white px-8 text-sm font-semibold text-kelana-ink transition-colors hover:border-kelana-olive hover:text-kelana-olive"
          >
            Lanjut belanja
          </LocalizedClientLink>
        </div>
      </div>
    </div>
  )
}
