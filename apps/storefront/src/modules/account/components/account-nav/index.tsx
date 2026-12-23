"use client"

import { ArrowRightOnRectangle } from "@medusajs/icons"
import { clx } from "@modules/common/components/ui"
import { useParams, usePathname } from "next/navigation"
import React from "react"

import { signout } from "@lib/data/customer"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ChevronDown from "@modules/common/icons/chevron-down"
import MapPin from "@modules/common/icons/map-pin"
import Package from "@modules/common/icons/package"
import User from "@modules/common/icons/user"

const OverviewIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
    <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
    <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
  </svg>
)

const StarIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
)

const TagIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
    <line x1="7" y1="7" x2="7.01" y2="7" />
  </svg>
)

const AccountNav = ({
  customer,
}: {
  customer: HttpTypes.StoreCustomer | null
}) => {
  const route = usePathname()
  const { countryCode } = useParams() as { countryCode: string }

  const handleLogout = async () => {
    await signout(countryCode)
  }

  const fullName =
    [customer?.first_name, customer?.last_name].filter(Boolean).join(" ") ||
    "Member"
  const initial = (customer?.first_name || customer?.email || "?")
    .charAt(0)
    .toUpperCase()
  const avatarUrl =
    ((customer?.metadata as Record<string, unknown>)?.avatar_url as string) ||
    ""

  return (
    <div>
      <div className="small:hidden" data-testid="mobile-account-nav">
        {route !== `/${countryCode}/account` ? (
          <LocalizedClientLink
            href="/account"
            className="flex items-center gap-x-2 text-small-regular py-2"
            data-testid="account-main-link"
          >
            <>
              <ChevronDown className="transform rotate-90" />
              <span>Akun</span>
            </>
          </LocalizedClientLink>
        ) : (
          <>
            <div className="text-xl font-bold text-kelana-ink mb-4">
              Halo {customer?.first_name}
            </div>
            <div className="text-base-regular rounded-2xl border border-ui-border-base bg-white">
              <ul>
                <li>
                  <LocalizedClientLink
                    href="/account/profile"
                    className="flex items-center justify-between py-4 border-b border-ui-border-base px-5"
                    data-testid="profile-link"
                  >
                    <>
                      <div className="flex items-center gap-x-3">
                        <User size={20} />
                        <span>Profil</span>
                      </div>
                      <ChevronDown className="transform -rotate-90" />
                    </>
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/account/addresses"
                    className="flex items-center justify-between py-4 border-b border-ui-border-base px-5"
                    data-testid="addresses-link"
                  >
                    <>
                      <div className="flex items-center gap-x-3">
                        <MapPin size={20} />
                        <span>Alamat</span>
                      </div>
                      <ChevronDown className="transform -rotate-90" />
                    </>
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/account/orders"
                    className="flex items-center justify-between py-4 border-b border-ui-border-base px-5"
                    data-testid="orders-link"
                  >
                    <div className="flex items-center gap-x-3">
                      <Package size={20} />
                      <span>Pesanan</span>
                    </div>
                    <ChevronDown className="transform -rotate-90" />
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/account/vip"
                    className="flex items-center justify-between py-4 border-b border-ui-border-base px-5"
                    data-testid="vip-link"
                  >
                    <div className="flex items-center gap-x-3">
                      <StarIcon />
                      <span>VIP Membership</span>
                    </div>
                    <ChevronDown className="transform -rotate-90" />
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    href="/account/vouchers"
                    className="flex items-center justify-between py-4 border-b border-ui-border-base px-5"
                    data-testid="vouchers-link"
                  >
                    <div className="flex items-center gap-x-3">
                      <TagIcon />
                      <span>Voucher Wallet</span>
                    </div>
                    <ChevronDown className="transform -rotate-90" />
                  </LocalizedClientLink>
                </li>
                <li>
                  <button
                    type="button"
                    className="flex items-center justify-between py-4 px-5 w-full"
                    onClick={handleLogout}
                    data-testid="logout-button"
                  >
                    <div className="flex items-center gap-x-3">
                      <ArrowRightOnRectangle />
                      <span>Keluar</span>
                    </div>
                    <ChevronDown className="transform -rotate-90" />
                  </button>
                </li>
              </ul>
            </div>
          </>
        )}
      </div>

      <div className="hidden small:block" data-testid="account-nav">
        <div className="rounded-3xl border border-ui-border-base bg-white p-5">
          <div className="mb-4 flex items-center gap-x-3 border-b border-ui-border-base pb-5">
            {avatarUrl ? (
              <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full ring-1 ring-stone-200">
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-kelana-olive text-base font-bold text-white">
                {initial}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-kelana-ink">
                {fullName}
              </p>
              <p
                className="truncate text-xs text-ui-fg-subtle"
                data-testid="customer-email"
                data-value={customer?.email}
              >
                {customer?.email}
              </p>
            </div>
          </div>

          <ul className="flex flex-col gap-y-1">
            <li>
              <AccountNavLink
                href="/account"
                route={route!}
                icon={<OverviewIcon />}
                data-testid="overview-link"
              >
                Ringkasan
              </AccountNavLink>
            </li>
            <li>
              <AccountNavLink
                href="/account/profile"
                route={route!}
                icon={<User size={20} />}
                data-testid="profile-link"
              >
                Profil
              </AccountNavLink>
            </li>
            <li>
              <AccountNavLink
                href="/account/addresses"
                route={route!}
                icon={<MapPin size={20} />}
                data-testid="addresses-link"
              >
                Alamat
              </AccountNavLink>
            </li>
            <li>
              <AccountNavLink
                href="/account/orders"
                route={route!}
                icon={<Package size={20} />}
                data-testid="orders-link"
              >
                Pesanan
              </AccountNavLink>
            </li>
            <li>
              <AccountNavLink
                href="/account/vip"
                route={route!}
                icon={<StarIcon />}
                data-testid="vip-link"
              >
                VIP Membership
              </AccountNavLink>
            </li>
            <li>
              <AccountNavLink
                href="/account/vouchers"
                route={route!}
                icon={<TagIcon />}
                data-testid="vouchers-link"
              >
                Voucher Wallet
              </AccountNavLink>
            </li>
          </ul>

          <div className="mt-4 border-t border-ui-border-base pt-4">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-x-3 rounded-xl px-3 py-2.5 text-sm text-ui-fg-subtle transition-colors hover:bg-ui-bg-subtle hover:text-kelana-ink"
              data-testid="logout-button"
            >
              <ArrowRightOnRectangle />
              Keluar
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

type AccountNavLinkProps = {
  href: string
  route: string
  icon: React.ReactNode
  children: React.ReactNode
  "data-testid"?: string
}

const AccountNavLink = ({
  href,
  route,
  icon,
  children,
  "data-testid": dataTestId,
}: AccountNavLinkProps) => {
  const { countryCode }: { countryCode: string } = useParams()

  const active = route.split(countryCode)[1] === href
  return (
    <LocalizedClientLink
      href={href}
      className={clx(
        "flex w-full items-center gap-x-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
        {
          "bg-kelana-olive/10 font-semibold text-kelana-olive-dark": active,
          "text-ui-fg-subtle hover:bg-ui-bg-subtle hover:text-kelana-ink":
            !active,
        }
      )}
      data-testid={dataTestId}
    >
      <>
        {icon}
        {children}
      </>
    </LocalizedClientLink>
  )
}

export default AccountNav