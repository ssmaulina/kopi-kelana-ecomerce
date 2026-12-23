"use client"

import { useState, useEffect } from "react"
import { Container, Text } from "@modules/common/components/ui"

import { isStripeLike, paymentInfoMap } from "@lib/constants"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"

type PaymentDetailsProps = {
  order: HttpTypes.StoreOrder
  isPaid?: boolean
}

const PaymentDetails = ({ order, isPaid: isPaidProp }: PaymentDetailsProps) => {
  const [returnRequests, setReturnRequests] = useState<Record<string, unknown>[]>([])
  const [hasReturnRequest, setHasReturnRequest] = useState(false)

  useEffect(() => {
    if (!order?.id) return
    const backendUrl = process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
    const publishableKey = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""
    fetch(`${backendUrl}/store/orders/${order.id}/return-request`, {
      headers: {
        "x-publishable-api-key": publishableKey,
      }
    })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.return_requests && data.return_requests.length > 0) {
          setReturnRequests(data.return_requests)
          setHasReturnRequest(true)
        }
      })
      .catch(() => {})
  }, [order?.id])

    const getPaymentUrl = (): string | undefined => {
    if (
      order.metadata?.xendit_invoice_url &&
      typeof order.metadata.xendit_invoice_url === "string" &&
      order.metadata.xendit_invoice_url.startsWith("http")
    ) {
      return order.metadata.xendit_invoice_url
    }
    const paymentCollections = (order.payment_collections as any[] | undefined) || []
    for (const pc of paymentCollections) {
      const payments = pc.payments || []
      const sessions = pc.payment_sessions || []
      for (const item of [...payments, ...sessions]) {
        const raw = item?.data || {}
        const nested1 = raw?.data && typeof raw.data === "object" ? raw.data : {}
        const nested2 =
          nested1?.data && typeof nested1.data === "object" ? nested1.data : {}
        const url =
          raw.invoice_url ||
          raw.invoiceUrl ||
          raw.checkout_url ||
          raw.payment_link ||
          nested1.invoice_url ||
          nested1.invoiceUrl ||
          nested1.checkout_url ||
          nested1.payment_link ||
          nested2.invoice_url ||
          nested2.invoiceUrl ||
          nested2.checkout_url ||
          nested2.payment_link ||
          item.invoice_url ||
          item.invoiceUrl ||
          item.checkout_url ||
          item.payment_link
        if (url && typeof url === "string" && url.startsWith("http")) {
          return url
        }
      }
    }
    return undefined
  }

  const paymentUrl = getPaymentUrl()

  const payment = (order.payment_collections as any[] | undefined)
    ?.flatMap((pc: any) => pc.payments || pc.payment_sessions || [])
    ?.find((p: any) => p.provider_id?.startsWith("pp_xendit") || p === (order.payment_collections as any)?.[0]?.payments?.[0]) || (order.payment_collections as any)?.[0]?.payments?.[0] || { provider_id: "pp_xendit_xendit", amount: order.total }
  const info = payment ? paymentInfoMap[payment.provider_id] : undefined

    const paymentCollections = (order.payment_collections as any[] | undefined) || []
  const isCollectionCompleted = paymentCollections.some(
    (pc: any) =>
      (pc.status || "").toLowerCase() === "completed" ||
      (pc.status || "").toLowerCase() === "authorized"
  )

  const paymentStatus = payment?.status || (payment?.data as any)?.status || order.payment_status
    const isPaid =
    Boolean(isPaidProp) ||
    Boolean(payment?.captured_at) ||
    Boolean(payment?.authorized_at) ||
    isCollectionCompleted ||
    paymentStatus === "captured" ||
    paymentStatus === "paid" ||
    (paymentStatus as string)?.toLowerCase() === "captured" ||
    (paymentStatus as string)?.toLowerCase() === "paid" ||
    (paymentStatus as string)?.toLowerCase() === "settled" ||
    (order.payment_status as string)?.toLowerCase() === "captured" ||
    (order.payment_status as string)?.toLowerCase() === "paid" ||
    order.metadata?.xendit_payment_status === "PAID" ||
    (payment?.data as any)?.status === "PAID" ||
    (payment?.data as any)?.status === "SETTLED"

  const latestReturnRequest = (returnRequests[0] || (order.metadata?.return_request as unknown)) as Record<string, any> | undefined

  const isOrderCompletedOrClosed =
    order.status === "completed" ||
    order.status === "canceled" ||
    order.status === "archived" ||
    (order.status as string)?.toLowerCase() === "completed" ||
    (order.status as string)?.toLowerCase() === "canceled" ||
    (order.status as string)?.toLowerCase() === "archived"

  const isFulfillmentDeliveredOrShipped =
    order.fulfillment_status === "delivered" ||
    order.fulfillment_status === "shipped" ||
    order.fulfillment_status === "fulfilled" ||
    (order.fulfillment_status as string)?.toLowerCase() === "delivered" ||
    (order.fulfillment_status as string)?.toLowerCase() === "shipped" ||
    (order.fulfillment_status as string)?.toLowerCase() === "fulfilled" ||
    (order.fulfillments || []).some((f: any) => f.delivered_at || f.shipped_at || f.fulfillment_status === "fulfilled")

  const isPaymentCapturedOrAuthorizedOrPaid =
    (order.payment_status as string) === "captured" ||
    (order.payment_status as string) === "authorized" ||
    (order.payment_status as string) === "paid" ||
    (order.payment_status as string)?.toLowerCase() === "captured" ||
    (order.payment_status as string)?.toLowerCase() === "authorized" ||
    (order.payment_status as string)?.toLowerCase() === "paid" ||
    order.metadata?.xendit_payment_status === "PAID" ||
    isPaid

  const hasCapturedOrAuthorizedSession = paymentCollections.some((pc: any) => {
    const sessions = [...(pc.payment_sessions || []), ...(pc.payments || [])]
    return sessions.some((s: any) => {
      const st = (s.status || s.data?.status || "").toLowerCase()
      return st === "captured" || st === "authorized" || st === "paid" || st === "settled"
    })
  })

  const canReturnOrComplain =
    order.status === "completed" ||
    order.status === "SELESAI" ||
    isFulfillmentDeliveredOrShipped

  const shouldHideXenditPayment =
    isOrderCompletedOrClosed ||
    isFulfillmentDeliveredOrShipped ||
    isPaymentCapturedOrAuthorizedOrPaid ||
    hasCapturedOrAuthorizedSession ||
    canReturnOrComplain ||
    hasReturnRequest ||
    Boolean(latestReturnRequest)

  const isOrderActive = !isOrderCompletedOrClosed
  const isPaymentUnpaid =
    !shouldHideXenditPayment &&
    !isPaymentCapturedOrAuthorizedOrPaid &&
    (order.payment_status as string) !== "captured" &&
    (order.payment_status as string) !== "authorized" &&
    (order.payment_status as string) !== "paid" &&
    !hasCapturedOrAuthorizedSession



  const refundAmount = ((latestReturnRequest?.items as any[]) || []).reduce((sum: number, rItem: any) => {
    const oItem = (order.items || []).find((oi: any) => oi.id === rItem.id || oi.product_title === rItem.title || oi.variant_title === rItem.title)
    const price = oItem?.unit_price ?? oItem?.total ?? 0
    return sum + (price * (rItem.quantity || 1))
  }, 0) || order.total || 0

  const bankAccount = (latestReturnRequest?.bank_account as string) || (latestReturnRequest?.is_xendit ? "Otomatis via Xendit" : ((order.metadata?.return_request as any)?.bank_account || "-"))

  const metaReturnReq = order.metadata?.return_request as Record<string, any> | undefined
  const isRefundCompleted =
    latestReturnRequest?.status === "selesai" ||
    latestReturnRequest?.status === "selesai_refund" ||
    latestReturnRequest?.status === "completed" ||
    latestReturnRequest?.status === "refunded" ||
    order.payment_status === "refunded" ||
    metaReturnReq?.status === "selesai" ||
    metaReturnReq?.status === "selesai_refund" ||
    metaReturnReq?.status === "completed" ||
    metaReturnReq?.status === "refunded"

  return (
    <div>
      <h2 className="text-xs font-semibold uppercase tracking-widest text-stone-900">
        Pembayaran
      </h2>
      {payment && (
        <div className="mt-4 flex flex-col gap-y-5">
          <div className="flex flex-col">
            <Text className="txt-medium-plus font-semibold text-stone-900 mb-1">
              Metode pembayaran
            </Text>
            <Text
              className="txt-medium text-stone-600"
              data-testid="payment-method"
            >
              {info?.title ?? payment.provider_id}
            </Text>
          </div>
          <div className="flex flex-col">
            <Text className="txt-medium-plus font-semibold text-stone-900 mb-1">
              Detail pembayaran
            </Text>
            <div className="flex items-center gap-2 txt-medium text-stone-600">
              {info?.icon && (
                <Container className="flex items-center h-7 w-fit p-2 bg-stone-100 rounded-lg">
                  {info.icon}
                </Container>
              )}
              <Text data-testid="payment-amount">
                {isStripeLike(payment.provider_id) && payment.data?.card_last4
                  ? `**** **** **** ${payment.data.card_last4}`
                  : `${convertToLocale({
                      amount: payment.amount,
                      currency_code: order.currency_code,
                    })} · ${isPaid ? `tercatat ${new Date(payment.created_at ?? "").toLocaleString("id-ID")}` : "Menunggu Pembayaran"}`}
              </Text>
            </div>
          </div>
          {isRefundCompleted && (
            <div className="mt-2 p-4 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 space-y-1.5" data-testid="refund-completed-info">
              <p className="font-bold text-sm flex items-center gap-1.5 text-purple-900">
                <span>✓</span> Dana telah dikembalikan (Refund Selesai)
              </p>
              <div className="text-xs space-y-1 text-purple-800">
                <p>Nominal Refund: <strong className="font-semibold">{convertToLocale({ amount: refundAmount, currency_code: order.currency_code || "idr" })}</strong></p>
                <p>Nomor Rekening Tujuan: <strong className="font-mono">{bankAccount}</strong></p>
              </div>
            </div>
          )}
          {isPaymentUnpaid && isOrderActive && (
            paymentUrl ? (
              <div className="mt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (paymentUrl) {
                      window.location.href = paymentUrl
                    }
                  }}
                  className="flex h-12 w-full items-center justify-center rounded-xl bg-amber-900 px-6 text-sm font-semibold text-white transition-colors hover:bg-amber-950 cursor-pointer shadow-sm"
                  data-testid="xendit-continue-payment-button"
                >
                  Lanjutkan Pembayaran Xendit
                </button>
              </div>
            ) : (
              <p className="mt-2 text-xs text-stone-500">
                Tautan pembayaran Xendit belum tersedia untuk pesanan ini.
              </p>
            )
          )}
        </div>
      )}
    </div>
  )
}

export default PaymentDetails