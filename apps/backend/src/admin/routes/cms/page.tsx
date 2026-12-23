import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Container, Heading, Button, Input, Textarea, toast } from "@medusajs/ui"
import React, { useEffect, useState } from "react"

type RibbonKey = "hot_sale" | "top_pick"
type RibbonEntry = { label: string; product_ids: string[] }
type AdminProduct = { id: string; title: string }

const RIBBON_META: { key: RibbonKey; defaultLabel: string }[] = [
  { key: "hot_sale", defaultLabel: "Hot Sale" },
  { key: "top_pick", defaultLabel: "Top Pick" },
]

const CmsSettingsPage = () => {
  const [form, setForm] = useState({
    heroTitle: "",
    heroSubtitle: "",
    heroBadge: "",
    heroButtonText: "",
    heroButtonLink: "",
    navBrandName: "",
    footerDescription: "",
    copyrightText: "",
    socialInstagram: "",
    socialFacebook: "",
    socialTwitter: "",
    socialTiktok: "",
    contactTitle: "",
    contactAddress: "",
    contactEmail: "",
    contactPhone: "",
    workingHours: "",
    whatsappNumber: "",
    whatsappMessage: "",
    whatsappEnabled: true,
    ribbons: {
      hot_sale: { label: "Hot Sale", product_ids: [] as string[] },
      top_pick: { label: "Top Pick", product_ids: [] as string[] },
    } as Record<RibbonKey, RibbonEntry>,
  })
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch("/admin/cms")
      .then((res) => res.json())
      .then((data) => {
        if (!data) return
        setForm((prev) => ({
          ...prev,
          ...data,
          ribbons: {
            hot_sale: {
              label: data.ribbons?.hot_sale?.label || "Hot Sale",
              product_ids: data.ribbons?.hot_sale?.product_ids || [],
            },
            top_pick: {
              label: data.ribbons?.top_pick?.label || "Top Pick",
              product_ids: data.ribbons?.top_pick?.product_ids || [],
            },
          },
        }))
      })
      .catch((err) => console.error(err))

    fetch("/admin/products?limit=100&fields=id,title")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.products)) setProducts(data.products)
      })
      .catch((err) => console.error(err))
  }, [])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const toggleRibbon = (key: RibbonKey, productId: string) => {
    setForm((prev) => {
      const ids = prev.ribbons[key].product_ids
      const next = ids.includes(productId)
        ? ids.filter((id) => id !== productId)
        : [...ids, productId]
      return {
        ...prev,
        ribbons: {
          ...prev.ribbons,
          [key]: { ...prev.ribbons[key], product_ids: next },
        },
      }
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch("/admin/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          heroBanners: [
            {
              title: form.heroTitle,
              subtitle: form.heroSubtitle,
              image: "",
              ctaLabel: form.heroButtonText,
              ctaHref: form.heroButtonLink,
            },
          ],
        }),
      })
      if (res.ok) toast.success("Pengaturan CMS berhasil disimpan")
      else toast.error("Gagal menyimpan pengaturan CMS")
    } catch {
      toast.error("Terjadi kesalahan saat menyimpan CMS")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Container className="divide-y p-6">
      <div className="pb-4">
        <Heading level="h1">Pengaturan CMS Dinamis</Heading>
        <p className="text-ui-fg-subtle text-small-regular mt-1">
          Kelola hero banner, ribbon produk (Hot Sale &amp; Top Pick), footer, media sosial, kontak, dan WhatsApp.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="pt-6 space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <Input
            name="heroTitle"
            value={form.heroTitle}
            onChange={handleChange}
            placeholder="Hero Title"
          />
          <Input
            name="heroBadge"
            value={form.heroBadge}
            onChange={handleChange}
            placeholder="Hero Badge"
          />
        </div>
        <Textarea
          name="heroSubtitle"
          value={form.heroSubtitle}
          onChange={handleChange}
          placeholder="Hero Subtitle"
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            name="heroButtonText"
            value={form.heroButtonText}
            onChange={handleChange}
            placeholder="Hero Button Text"
          />
          <Input
            name="heroButtonLink"
            value={form.heroButtonLink}
            onChange={handleChange}
            placeholder="Hero Button Link"
          />
        </div>

        <div className="pt-4 border-t space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Heading level="h2">Ribbon Produk (Hot Sale &amp; Top Pick)</Heading>
            <span className="text-xs text-ui-fg-subtle">
              *Produk Flash Sale dikelola langsung melalui menu <strong>Flash Sale</strong> di sidebar.
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {RIBBON_META.map(({ key, defaultLabel }) => {
              const selected = form.ribbons[key].product_ids
              return (
                <div key={key} className="rounded-lg border p-4 space-y-2">
                  <div className="text-small font-semibold">
                    {defaultLabel} ({selected.length})
                  </div>
                  <div className="max-h-48 overflow-y-auto space-y-1.5">
                    {products.map((p) => (
                      <label
                        key={`${key}-${p.id}`}
                        className="flex items-center gap-2 text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selected.includes(p.id)}
                          onChange={() => toggleRibbon(key, p.id)}
                        />
                        <span>{p.title}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 pt-4 border-t">
          <Textarea
            name="footerDescription"
            value={form.footerDescription}
            onChange={handleChange}
            placeholder="Footer Description"
          />
          <Input
            name="copyrightText"
            value={form.copyrightText}
            onChange={handleChange}
            placeholder="Copyright Text"
          />
          <Input
            name="socialInstagram"
            value={form.socialInstagram}
            onChange={handleChange}
            placeholder="Instagram URL"
          />
          <Input
            name="socialFacebook"
            value={form.socialFacebook}
            onChange={handleChange}
            placeholder="Facebook URL"
          />
          <Input
            name="contactTitle"
            value={form.contactTitle}
            onChange={handleChange}
            placeholder="Contact Title"
          />
          <Input
            name="contactEmail"
            value={form.contactEmail}
            onChange={handleChange}
            placeholder="Contact Email"
          />
          <Input
            name="contactPhone"
            value={form.contactPhone}
            onChange={handleChange}
            placeholder="Contact Phone"
          />
          <Input
            name="workingHours"
            value={form.workingHours}
            onChange={handleChange}
            placeholder="Working Hours"
          />
          <Input
            name="whatsappNumber"
            value={form.whatsappNumber}
            onChange={handleChange}
            placeholder="WhatsApp Number"
          />
          <Input
            name="whatsappMessage"
            value={form.whatsappMessage}
            onChange={handleChange}
            placeholder="WhatsApp Message"
          />
        </div>
        <Textarea
          name="contactAddress"
          value={form.contactAddress}
          onChange={handleChange}
          placeholder="Contact Address"
        />
        <Button type="submit" isLoading={loading}>
          Simpan Perubahan CMS
        </Button>
      </form>
    </Container>
  )
}

export const config = defineRouteConfig({ label: "CMS & Konten", icon: undefined })
export default CmsSettingsPage
