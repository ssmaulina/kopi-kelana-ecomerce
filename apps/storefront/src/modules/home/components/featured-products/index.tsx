import { HttpTypes } from "@medusajs/types"
import { listProducts } from "@lib/data/products"
import ProductRail from "@modules/home/components/featured-products/product-rail"
import ProductPreview from "@modules/products/components/product-preview"

export type CmsRibbons = {
  flash_sale?: { label?: string; product_ids?: string[] }
  hot_sale?: { label?: string; product_ids?: string[] }
  top_pick?: { label?: string; product_ids?: string[] }
}

async function getCmsRibbons(): Promise<CmsRibbons> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
  ).replace(/\/+$/, "")
  const pubKey = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

  try {
    const res = await fetch(`${baseUrl}/store/cms`, {
      headers: pubKey ? { "x-publishable-api-key": pubKey } : undefined,
      cache: "no-store",
    })
    if (!res.ok) return {}
    const data = await res.json()
    return data?.ribbons || {}
  } catch {
    return {}
  }
}

export default async function FeaturedProducts({
  collections,
  region,
}: {
  collections: HttpTypes.StoreCollection[]
  region: HttpTypes.StoreRegion
}) {
  const ribbons = await getCmsRibbons()

  const sections = [
    {
      key: "hot_sale",
      eyebrow: "Paling Laris",
      title: ribbons.hot_sale?.label || "Hot Sale",
      ids: ribbons.hot_sale?.product_ids || [],
      badgeClass: "bg-amber-600 text-white",
    },
    {
      key: "top_pick",
      eyebrow: "Rekomendasi Roaster",
      title: ribbons.top_pick?.label || "Top Pick",
      ids: ribbons.top_pick?.product_ids || [],
      badgeClass: "bg-kelana-olive text-white",
    },
  ].filter((sec) => sec.ids.length > 0)

  const allSelectedIds = Array.from(new Set(sections.flatMap((s) => s.ids)))
  const productsMap = new Map<string, HttpTypes.StoreProduct>()

  if (allSelectedIds.length > 0) {
    const {
      response: { products },
    } = await listProducts({
      regionId: region.id,
      queryParams: {
        id: allSelectedIds,
        limit: 50,
        fields: "*variants.calculated_price",
      },
    })
    for (const p of products || []) {
      productsMap.set(p.id, p)
    }
  }

  return (
    <>
      {sections.map((section) => {
        const sectionProducts = section.ids
          .map((id) => productsMap.get(id))
          .filter((p): p is HttpTypes.StoreProduct => Boolean(p))

        if (sectionProducts.length === 0) return null

        return (
          <li key={section.key} className="content-container py-8 border-b border-ui-border-base/60">
            <div className="flex flex-col gap-1 mb-6">
              <span className="text-xs font-semibold uppercase tracking-[0.25em] text-kelana-olive">
                {section.eyebrow}
              </span>
              <h2 className="text-2xl small:text-3xl font-bold text-kelana-ink">
                {section.title}
              </h2>
            </div>

            <ul className="grid grid-cols-2 small:grid-cols-4 gap-x-5 gap-y-8">
              {sectionProducts.map((product) => (
                <li
                  key={`${section.key}-${product.id}`}
                  className="relative [&_[class*='left-']]:hidden"
                >
                  <div className="pointer-events-none absolute right-2.5 top-2.5 z-20">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shadow-sm ${section.badgeClass}`}
                    >
                      {section.title}
                    </span>
                  </div>
                  <ProductPreview product={product} region={region} isFeatured />
                </li>
              ))}
            </ul>
          </li>
        )
      })}

      {(Array.isArray(collections) ? collections : []).map((collection) => (
        <li key={collection.id}>
          <ProductRail collection={collection} region={region} />
        </li>
      ))}
    </>
  )
}
