import React from "react"

import { HttpTypes } from "@medusajs/types"

import AccountNav from "../components/account-nav"

interface AccountLayoutProps {
  customer: HttpTypes.StoreCustomer | null
  children: React.ReactNode
}

const benefits = [
  "Pantau status pesananmu",
  "Simpan alamat untuk checkout lebih cepat",
  "Kelola profil dan data akunmu",
]

const CheckIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
)

const AccountLayout: React.FC<AccountLayoutProps> = ({
  customer,
  children,
}) => {
  if (!customer) {
    return (
      <div className="flex-1 py-8 small:py-12" data-testid="account-page">
        <div className="content-container max-w-6xl">
          <div className="grid overflow-hidden rounded-[2rem] border border-ui-border-base bg-white small:grid-cols-[2fr_3fr]">
            <aside className="relative hidden flex-col overflow-hidden bg-kelana-olive-dark p-10 text-kelana-ivory small:flex">
              <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-kelana-olive/60 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#C9A24B]/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-40 -right-40 h-[28rem] w-[28rem] rounded-full border border-kelana-ivory/10" />
              <div className="pointer-events-none absolute -bottom-28 -right-28 h-80 w-80 rounded-full border border-kelana-ivory/10" />
              <div className="pointer-events-none absolute -bottom-16 -right-16 h-52 w-52 rounded-full border border-kelana-ivory/15" />

              <span className="relative text-xs font-semibold uppercase tracking-[0.3em] text-[#C9A24B]">
                Kopi Kelana
              </span>

              <div className="relative my-auto flex flex-col gap-10 py-10">
                <h2 className="text-4xl font-bold leading-[1.1]">
                  Satu akun untuk semua perjalanan rasamu.
                </h2>

                <ul className="flex flex-col gap-4 text-sm text-kelana-ivory/80">
                  {benefits.map((benefit) => (
                    <li key={benefit} className="flex items-center gap-x-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-kelana-ivory/15 text-kelana-ivory">
                        <CheckIcon />
                      </span>
                      {benefit}
                    </li>
                  ))}
                </ul>
              </div>
            </aside>

            <div className="flex flex-col items-center justify-center p-6 small:p-12">
              <div className="w-full max-w-sm">{children}</div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const fullName =
    [customer.first_name, customer.last_name].filter(Boolean).join(" ") ||
    "Member"
    const initial = (customer.first_name || customer.email || "?")
    .charAt(0)
    .toUpperCase()
  const avatarUrl =
    ((customer.metadata as Record<string, unknown>)?.avatar_url as string) ||
    ""

  return (
    <div className="flex-1 py-6 small:py-10" data-testid="account-page">
      <div className="content-container max-w-6xl">
        <section className="relative overflow-hidden rounded-[2rem] bg-kelana-olive-dark text-kelana-ivory">
          <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-kelana-olive/60 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-[#C9A24B]/20 blur-3xl" />

          <div className="relative flex flex-col gap-5 px-6 py-10 small:flex-row small:items-center small:gap-8 small:px-12 small:py-14">
            {avatarUrl ? (
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full ring-2 ring-kelana-ivory/40 shadow-md">
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-kelana-ivory text-3xl font-bold text-kelana-olive-dark">
                {initial}
              </div>
            )}

            <div className="min-w-0">
              <span className="text-xs font-semibold uppercase tracking-[0.3em] text-[#C9A24B]">
                Akun member
              </span>
              <h1
                className="mt-2 text-3xl font-bold leading-tight small:text-5xl"
                data-testid="welcome-message"
                data-value={customer.first_name}
              >
                Halo, {customer.first_name || fullName}
              </h1>
              <p
                className="mt-2 truncate text-sm text-kelana-ivory/70"
                data-testid="customer-email"
                data-value={customer.email}
              >
                {customer.email}
              </p>
            </div>
          </div>
        </section>

        <div className="mt-6">
          <AccountNav customer={customer} />
        </div>

        <div className="mt-6 rounded-3xl border border-ui-border-base bg-white p-6 small:p-10">
          {children}
        </div>
      </div>
    </div>
  )
}

export default AccountLayout