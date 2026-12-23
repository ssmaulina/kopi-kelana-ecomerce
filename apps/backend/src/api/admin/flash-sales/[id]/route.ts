import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { deletePriceListsWorkflow } from "@medusajs/medusa/core-flows"
import fs from "fs"
import path from "path"

export async function DELETE(
  req: MedusaRequest,
  res: MedusaResponse
) {
  try {
    const filePath = path.join(process.cwd(), "data", "flash-sales.json")
    let id = req.params?.id || req.query?.id || (req.body as any)?.id
    if (!id && req.url) {
      try {
        const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`)
        id = urlObj.searchParams.get("id") || urlObj.pathname.split("/").pop()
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
