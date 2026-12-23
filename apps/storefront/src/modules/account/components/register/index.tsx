"use client"

import { useActionState, useState } from "react"
import { useParams } from "next/navigation"
import Input from "@modules/common/components/input"
import { LOGIN_VIEW } from "@modules/account/templates/login-template"
import ErrorMessage from "@modules/checkout/components/error-message"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { signup } from "@lib/data/customer"
import { sdk } from "@lib/config"

type Props = {
  setCurrentView: (view: LOGIN_VIEW) => void
}

const Register = ({ setCurrentView }: Props) => {
  const [message, formAction] = useActionState(signup, null)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [googleError, setGoogleError] = useState<string | null>(null)
  const { countryCode } = useParams() as { countryCode: string }
  const currentCountry = countryCode || "id"

  const registerWithGoogle = async () => {
    try {
      setGoogleLoading(true)
      setGoogleError(null)

      const callbackUrl = `${window.location.origin}/${currentCountry}/auth/google/callback`

      const result = await sdk.auth.login("customer", "google", {
        callbackUrl,
      })

      if (
        typeof result === "object" &&
        result !== null &&
        ("mfa_required" in result || "verification_required" in result)
      ) {
        throw new Error("Akun memerlukan proses verifikasi tambahan.")
      }

      if (
        typeof result === "object" &&
        result !== null &&
        "location" in result &&
        typeof result.location === "string"
      ) {
        window.location.href = result.location
        return
      }

      if (typeof result === "string") {
        window.location.reload()
        return
      }

      throw new Error("Autentikasi Google gagal.")
    } catch (error) {
      setGoogleError(
        error instanceof Error ? error.message : "Gagal mendaftar dengan Google."
      )
      setGoogleLoading(false)
    }
  }

  return (
    <div
      className="max-w-sm flex flex-col items-center mx-auto"
      data-testid="register-page"
    >
      <h1 className="text-2xl font-bold text-kelana-ink text-center mb-2">
        Gabung jadi member
      </h1>
      <p className="text-center text-base-regular text-ui-fg-subtle mb-6">
        Belanja lebih cepat dan lacak pesananmu di satu tempat.
      </p>
      {message?.state === "verification_required" && (
        <div
          className="w-full mb-4 text-center text-base-regular text-ui-fg-base bg-ui-bg-subtle border border-ui-border-base rounded-rounded p-4"
          data-testid="register-verification-message"
        >
          Kami mengirim tautan verifikasi ke <strong>{message.email}</strong>.
          Cek kotak masukmu untuk memverifikasi email, lalu masuk.
        </div>
      )}
      <form className="w-full flex flex-col" action={formAction}>
        <div className="flex flex-col w-full gap-y-2">
          <div className="grid grid-cols-2 gap-x-2">
            <Input
              label="Nama depan"
              name="first_name"
              required
              autoComplete="given-name"
              data-testid="first-name-input"
            />
            <Input
              label="Nama belakang"
              name="last_name"
              autoComplete="family-name"
              data-testid="last-name-input"
            />
          </div>
          <Input
            label="Email"
            name="email"
            required
            type="email"
            autoComplete="email"
            data-testid="email-input"
          />
          <Input
            label="Nomor telepon (opsional)"
            name="phone"
            type="tel"
            autoComplete="tel"
            data-testid="phone-input"
          />
          <Input
            label="Kata sandi"
            name="password"
            required
            type="password"
            autoComplete="new-password"
            data-testid="password-input"
          />
        </div>
        <ErrorMessage
          error={message?.state === "error" ? message.error : null}
          data-testid="register-error"
        />
        <SubmitButton
          className="w-full mt-6 !rounded-full !border-kelana-olive !bg-kelana-olive !text-white hover:!bg-kelana-olive-dark"
          size="large"
          data-testid="register-button"
        >
          Daftar
        </SubmitButton>
      </form>

      <div className="my-5 flex w-full items-center gap-3">
        <div className="h-px flex-1 bg-ui-border-base" />
        <span className="text-small-regular text-ui-fg-subtle">atau</span>
        <div className="h-px flex-1 bg-ui-border-base" />
      </div>

      <button
        type="button"
        onClick={registerWithGoogle}
        disabled={googleLoading}
        className="w-full rounded-full border border-ui-border-base py-3 text-small-regular font-medium hover:bg-ui-bg-subtle disabled:opacity-50"
      >
        {googleLoading ? "Menghubungkan..." : "Daftar dengan Google"}
      </button>

      <ErrorMessage error={googleError} />

      <span className="text-center text-ui-fg-subtle text-small-regular mt-4">
        Dengan mendaftar, kamu menyetujui{" "}
        <LocalizedClientLink
          href="/content/privacy-policy"
          className="underline"
        >
          Kebijakan Privasi
        </LocalizedClientLink>{" "}
        dan{" "}
        <LocalizedClientLink
          href="/content/terms-of-use"
          className="underline"
        >
          Ketentuan Penggunaan
        </LocalizedClientLink>{" "}
        Kopi Kelana.
      </span>

      <span className="text-center text-ui-fg-subtle text-small-regular mt-6">
        Sudah jadi member?{" "}
        <button
          onClick={() => setCurrentView(LOGIN_VIEW.SIGN_IN)}
          className="font-medium text-kelana-olive underline"
        >
          Masuk
        </button>
        .
      </span>
    </div>
  )
}

export default Register
