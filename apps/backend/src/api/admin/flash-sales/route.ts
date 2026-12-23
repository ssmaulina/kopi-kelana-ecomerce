import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  createPriceListsWorkflow,
  deletePriceListsWorkflow,
} from "@medusajs/medusa/core-flows"
import fs from "fs"
import path from "path"

async function syncFlashSalePriceList(scope: any, sale: any) {
  try {
    const query = scope.resolve("query") as any

    // Jika Flash Sale dinonaktifkan atau tidak ada produk, hapus Price List terkait
    if (sale.is_active === false || (!sale.productIds?.length && !sale.items?.length)) {
      if (sale.price_list_id) {
        await deletePriceListsWorkflow(scope)
          .run({ input: { ids: [sale.price_list_id] } })
          .catch(() => {})
        sale.price_list_id = undefined
      }
      return
    }

    const productIds = Array.from(
      new Set([
        ...(sale.productIds || []),
        ...((sale.items || []).map((i: any) => i.product_id)),
      ])
    )

        // Ambil harga asli + price_rules setiap varian produk dari database
    const { data: products } = await query.graph({
      entity: "product",
      filters: { id: productIds },
      fields: ["id", "variants.id", "variants.prices.*", "variants.prices.price_rules.*"],
    })

    const pricesPayload: Array<{
      amount: number
      currency_code: string
      variant_id: string
      rules?: Record<string, string>
    }> = []

    for (const product of products || []) {
      const itemConfig = (sale.items || []).find((i: any) => i.product_id === product.id)
      const discountType = itemConfig?.discount_type || "percentage"
      const discountValue = Number(itemConfig?.discount_value ?? sale.discountPercentage ?? 15)

      for (const variant of product.variants || []) {
        const basePrices = variant.prices || []
        for (const p of basePrices) {
          if (p.price_list_id) continue
          const originalAmount = Number(p.amount || 0)
          if (originalAmount <= 0) continue

          const promoAmount =
            discountType === "percentage"
              ? Math.max(0, Math.round(originalAmount * (1 - discountValue / 100)))
              : Math.max(0, Math.round(originalAmount - discountValue))

          // Salin price_rules (seperti region_id) agar cocok dengan query Storefront
          const rules: Record<string, string> = {}
          if (Array.isArray(p.price_rules)) {
            for (const rule of p.price_rules) {
              if (rule?.attribute && rule?.value) {
                rules[rule.attribute] = rule.value
              }
            }
          }

          pricesPayload.push({
            amount: promoAmount,
            currency_code: p.currency_code || "idr",
            variant_id: variant.id,
            ...(Object.keys(rules).length > 0 ? { rules } : {}),
          })
        }
      }
    }

    const parsedStart = sale.startsAt ? new Date(sale.startsAt) : new Date()
    const startsAt =
      parsedStart.getTime() <= Date.now()
        ? new Date(Date.now() - 60_000).toISOString()
        : parsedStart.toISOString()
    const endsAt = sale.expiresAt ? new Date(sale.expiresAt).toISOString() : undefined

    if (sale.price_list_id) {
      await deletePriceListsWorkflow(scope)
        .run({ input: { ids: [sale.price_list_id] } })
        .catch(() => {})
      sale.price_list_id = undefined
    }

          if (pricesPayload.length > 0) {
      const { result } = await createPriceListsWorkflow(scope).run({
        input: {
          price_lists_data: [
            {
              title: `[Flash Sale] ${sale.title}`,
              description: sale.description?.trim() || `Promo otomatis dari ${sale.title}`,
              type: "sale",
              status: "active",
              starts_at: startsAt,
              ends_at: endsAt,
              rules: {},
              prices: pricesPayload,
            },
          ] as any,
        },
      })

      if (Array.isArray(result) && result[0]?.id) {
        sale.price_list_id = result[0].id
      }
    }

  } catch (err) {
    console.error("Gagal sinkronisasi Price List Flash Sale:", err)
  }
}

export async function GET(
  req: MedusaRequest,
  res: MedusaResponse
) {
  try {
    const filePath = path.join(process.cwd(), "data", "flash-sales.json")
    if (!fs.existsSync(filePath)) {
      return res.json({ flashSales: [] })
    }
    const data = fs.readFileSync(filePath, "utf-8")
    res.json({ flashSales: JSON.parse(data) })
  } catch (error) {
    res.status(500).json({ error: String(error) })
  }
}

export async function POST(
  req: MedusaRequest,
  res: MedusaResponse
) {
  try {
    const filePath = path.join(process.cwd(), "data", "flash-sales.json")
    const body = req.body as any

    let flashSales: any[] = []
    if (fs.existsSync(filePath)) {
      flashSales = JSON.parse(fs.readFileSync(filePath, "utf-8"))
    }

    const existing = body.id ? flashSales.find((f: any) => f.id === body.id) : undefined

    const newSale: any = {
      id: body.id || `fs_${Date.now()}`,
      title: body.title || "Flash Sale",
      description: body.description || "",
      discountPercentage: Number(body.discountPercentage) || 15,
      startsAt: body.startsAt || body.start_date || new Date().toISOString(),
      expiresAt: body.expiresAt || body.end_date || new Date(Date.now() + 86400000).toISOString(),
      is_active: body.is_active !== undefined ? Boolean(body.is_active) : true,
      productIds: body.productIds || [],
      items: body.items || [],
      price_list_id: existing?.price_list_id,
    }

    await syncFlashSalePriceList(req.scope, newSale)

    const index = flashSales.findIndex((f: any) => f.id === newSale.id)
    if (index >= 0) {
      flashSales[index] = newSale
    } else {
      flashSales.push(newSale)
    }

    const dir = path.dirname(filePath)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
    fs.writeFileSync(filePath, JSON.stringify(flashSales, null, 2), "utf-8")

    res.json({ success: true, flashSale: newSale, flashSales })
  } catch (error) {
    res.status(500).json({ error: String(error) })
  }
}

export async function DELETE(
  req: MedusaRequest,
  res: MedusaResponse
) {
  try {
    const filePath = path.join(process.cwd(), "data", "flash-sales.json")
    let id = req.query?.id || (req.body as any)?.id
    if (!id && req.url) {
      try {
        const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`)
        id = urlObj.searchParams.get("id") || urlObj.searchParams.get("flash_sale_id") || urlObj.pathname.split("/").pop()
      } catch {}
    }
    if (!id) {
      return res.status(400).json({ error: "Missing flash sale id" })
    }

    if (!fs.existsSync(filePath)) {
      return res.json({ success: true, flashSales: [] })
    }

    let flashSales: any[] = JSON.parse(fs.readFileSync(filePath, "utf-8"))
    const target = flashSales.find((f: any) => f.id === id)
    if (target?.price_list_id) {
      await deletePriceListsWorkflow(req.scope)
        .run({ input: { ids: [target.price_list_id] } })
        .catch(() => {})
    }

    flashSales = flashSales.filter((f: any) => f.id !== id)
    fs.writeFileSync(filePath, JSON.stringify(flashSales, null, 2), "utf-8")

    res.json({ success: true, flashSales })
  } catch (error) {
    res.status(500).json({ error: String(error) })
  }
}
