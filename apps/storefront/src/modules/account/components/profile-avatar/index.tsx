"use client"

import React, { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { HttpTypes } from "@medusajs/types"
import { updateCustomer } from "@lib/data/customer"
import { Badge, Button } from "@modules/common/components/ui"

type ProfileAvatarProps = {
  customer: HttpTypes.StoreCustomer
}

function resizeAndCompressImage(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement("canvas")
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext("2d")
        if (!ctx) {
          reject(new Error("Gagal memproses gambar."))
          return
        }

        // Crop bagian tengah gambar agar rasio 1:1 proporsional
        const minSide = Math.min(img.width, img.height)
        const sx = (img.width - minSide) / 2
        const sy = (img.height - minSide) / 2

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size)
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82)
        resolve(dataUrl)
      }
      img.onerror = () => reject(new Error("File gambar tidak valid."))
      img.src = reader.result as string
    }
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."))
    reader.readAsDataURL(file)
  })
}

const ProfileAvatar: React.FC<ProfileAvatarProps> = ({ customer }) => {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const initialAvatar =
    ((customer.metadata as Record<string, unknown>)?.avatar_url as string) || ""

  const [avatarUrl, setAvatarUrl] = useState<string>(initialAvatar)
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const initialLetter = (customer.first_name || customer.email || "?")
    .charAt(0)
    .toUpperCase()

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setErrorMsg(null)
    setSuccessMsg(null)

    if (!file.type.startsWith("image/")) {
      setErrorMsg("Pilih file gambar (JPG, PNG, atau WebP).")
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Ukuran gambar maksimal 5 MB.")
      return
    }

    setSaving(true)
    try {
      const compressedDataUrl = await resizeAndCompressImage(file, 256)
      await updateCustomer({
        metadata: {
          ...(customer.metadata || {}),
          avatar_url: compressedDataUrl,
        },
      })
      setAvatarUrl(compressedDataUrl)
      setSuccessMsg("Foto profil berhasil diperbarui")
      router.refresh()
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan foto profil."
      )
    } finally {
      setSaving(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  const handleRemoveAvatar = async () => {
    setErrorMsg(null)
    setSuccessMsg(null)
    setSaving(true)
    try {
      await updateCustomer({
        metadata: {
          ...(customer.metadata || {}),
          avatar_url: "",
        },
      })
      setAvatarUrl("")
      setSuccessMsg("Foto profil dihapus")
      router.refresh()
    } catch {
      setErrorMsg("Gagal menghapus foto profil.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-y-3" data-testid="account-avatar-editor">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full ring-2 ring-stone-200 shadow-xs">
              <img
                src={avatarUrl}
                alt={customer.first_name || "Foto Profil"}
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-kelana-olive text-xl font-bold text-white shadow-xs">
              {initialLetter}
            </div>
          )}

          <div className="flex flex-col">
            <span className="uppercase text-ui-fg-base font-medium text-small-regular">
              Foto Profil
            </span>
            <span className="text-xs text-stone-500 mt-0.5">
              Format JPG, PNG, atau WebP (maks. 5 MB). Otomatis menyesuaikan bingkai lingkaran.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <Button
            type="button"
            variant="secondary"
            isLoading={saving}
            className="min-h-[32px] py-1 px-4"
            onClick={() => fileInputRef.current?.click()}
          >
            {avatarUrl ? "Ganti Foto" : "Unggah Foto"}
          </Button>
          {avatarUrl && (
            <Button
              type="button"
              variant="transparent"
              disabled={saving}
              className="min-h-[32px] py-1 px-3 text-red-600 hover:text-red-700"
              onClick={handleRemoveAvatar}
            >
              Hapus
            </Button>
          )}
        </div>
      </div>

      {successMsg && (
        <div>
          <Badge className="p-2" color="green">
            <span>{successMsg}</span>
          </Badge>
        </div>
      )}

      {errorMsg && (
        <div>
          <Badge className="p-2" color="red">
            <span>{errorMsg}</span>
          </Badge>
        </div>
      )}
    </div>
  )
}

export default ProfileAvatar
