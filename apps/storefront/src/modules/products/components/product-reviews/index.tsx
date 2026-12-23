"use client"

import React from "react"
import { ProductReview } from "@lib/data/reviews"
import { RatingStars } from "./rating-stars"
import { HttpTypes } from "@medusajs/types"

type ProductReviewsProps = {
  productId: string
  initialReviews: ProductReview[]
  initialAverageRating: number
  initialTotalReviews: number
  customer: HttpTypes.StoreCustomer | null
  countryCode: string
  hasCompletedPurchase: boolean
}

export const ProductReviews: React.FC<ProductReviewsProps> = ({
  initialReviews,
  initialAverageRating,
  initialTotalReviews,
}) => {
  return (
    <section
      className="rounded-2xl border border-stone-200 bg-white p-8 small:p-12 my-12 shadow-sm"
      data-testid="product-reviews-section"
    >
      <div className="flex flex-col gap-y-8">
        <div className="flex flex-col small:flex-row small:items-center justify-between gap-6 border-b border-stone-100 pb-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.3em] text-amber-800">
              Ulasan & Penilaian
            </span>
            <h2 className="mt-2 text-2xl font-bold text-stone-900 small:text-3xl">
              Ulasan Pelanggan ({initialTotalReviews})
            </h2>
          </div>
          <div className="flex items-center gap-4 bg-stone-50 p-4 rounded-xl border border-stone-100">
            <RatingStars
              rating={initialAverageRating}
              totalReviews={initialTotalReviews}
              size="lg"
            />
          </div>
        </div>

        {/* Reviews List */}
        <div className="grid gap-6">
          {initialReviews.length === 0 ? (
            <p className="text-sm text-stone-500 text-center py-6">
              Belum ada ulasan untuk produk ini.
            </p>
          ) : (
            initialReviews.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col gap-3 rounded-2xl border border-stone-200 p-6 bg-stone-50/50 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-stone-900 text-base">
                    {rev.customer_name || "Pelanggan"}
                  </span>
                  <span className="text-xs text-stone-500">
                    {new Date(rev.created_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <RatingStars rating={rev.rating} size="sm" />
                {rev.comment && (
                  <p className="text-sm text-stone-600 leading-relaxed">
                    {rev.comment}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  )
}
