import { HttpTypes } from "@medusajs/types"
import { Container } from "@modules/common/components/ui"
import Checkbox from "@modules/common/components/checkbox"
import Input from "@modules/common/components/input"
import { mapKeys } from "lodash"
import React, { useEffect, useMemo, useState } from "react"
import AddressSelect from "../address-select"
import AddressDropdowns from "@modules/common/components/address-dropdowns"
import CountrySelect from "../country-select"

const ShippingAddress = ({
  customer,
  cart,
  checked,
  onChange,
}: {
  customer: HttpTypes.StoreCustomer | null
  cart: HttpTypes.StoreCart | null
  checked: boolean
  onChange: () => void
}) => {
  const [formData, setFormData] = useState<Record<string, string>>({
    "shipping_address.first_name": cart?.shipping_address?.first_name || "",
    "shipping_address.last_name": cart?.shipping_address?.last_name || "",
    "shipping_address.address_1": cart?.shipping_address?.address_1 || "",
    "shipping_address.company": cart?.shipping_address?.company || "",
    "shipping_address.postal_code": cart?.shipping_address?.postal_code || "",
    "shipping_address.city": cart?.shipping_address?.city || "",
    "shipping_address.country_code": cart?.shipping_address?.country_code || "",
    "shipping_address.province": cart?.shipping_address?.province || "",
    "shipping_address.phone": cart?.shipping_address?.phone || "",
    "shipping_address.destination_id": (cart?.shipping_address?.metadata as any)?.destination_id || (cart?.shipping_address?.metadata as any)?.subdistrict_id || "",
    email: cart?.email || "",
  })

  const countriesInRegion = useMemo(
    () => cart?.region?.countries?.map((c) => c.iso_2),
    [cart?.region]
  )

  // check if customer has saved addresses that are in the current region
  const addressesInRegion = useMemo(
    () =>
      customer?.addresses.filter(
        (a) => a.country_code && countriesInRegion?.includes(a.country_code)
      ),
    [customer?.addresses, countriesInRegion]
  )

  const setFormAddress = (
    address?: HttpTypes.StoreCartAddress,
    email?: string
  ) => {
    if (address) {
      const destId = (address?.metadata as any)?.destination_id || (address?.metadata as any)?.subdistrict_id || (address?.metadata as any)?.rajaongkir_destination_id || ""
      setFormData((prevState: Record<string, string>) => ({
        ...prevState,
        "shipping_address.first_name": address?.first_name || "",
        "shipping_address.last_name": address?.last_name || "",
        "shipping_address.address_1": address?.address_1 || "",
        "shipping_address.company": address?.company || "",
        "shipping_address.postal_code": address?.postal_code || "",
        "shipping_address.city": address?.city || "",
        "shipping_address.country_code": address?.country_code || "",
        "shipping_address.province": address?.province || "",
        "shipping_address.phone": address?.phone || "",
        "shipping_address.destination_id": destId,
      }))
    }

    if (email) {
      setFormData((prevState: Record<string, string>) => ({
        ...prevState,
        email: email,
      }))
    }
  }

    const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    if (!initialized && cart) {
      if (cart.shipping_address && cart.shipping_address.address_1) {
        setFormAddress(cart.shipping_address, cart.email || customer?.email)
        setInitialized(true)
      } else if (addressesInRegion && addressesInRegion.length > 0) {
        const defaultAddr =
          addressesInRegion.find((a) => a.is_default_shipping) ||
          addressesInRegion[0]
        setFormAddress(
          defaultAddr as unknown as HttpTypes.StoreCartAddress,
          cart.email || customer?.email
        )
        setInitialized(true)
      } else if (customer?.email && !cart.email) {
        setFormAddress(undefined, customer.email)
        setInitialized(true)
      }
    }
  }, [cart, addressesInRegion, customer?.email, initialized])

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLInputElement | HTMLSelectElement
    >
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  return (
    <>
      {customer && (addressesInRegion?.length || 0) > 0 && (
        <Container className="mb-6 flex flex-col gap-y-4 p-5">
          <p className="text-small-regular">
            {`Halo ${customer.first_name}, mau pakai salah satu alamat tersimpanmu?`}
          </p>
          <AddressSelect
            addresses={customer.addresses}
            addressInput={
              mapKeys(formData, (_, key) =>
                key.replace("shipping_address.", "")
              ) as unknown as HttpTypes.StoreCartAddress
            }
            onSelect={setFormAddress}
          />
        </Container>
      )}
      <div className="grid grid-cols-1 gap-4 small:grid-cols-2">
        <Input
          label="Nama depan"
          name="shipping_address.first_name"
          autoComplete="given-name"
          value={formData["shipping_address.first_name"]}
          onChange={handleChange}
          required
          data-testid="shipping-first-name-input"
        />
        <Input
          label="Nama belakang (opsional)"
          name="shipping_address.last_name"
          autoComplete="family-name"
          value={formData["shipping_address.last_name"]}
          onChange={handleChange}
          data-testid="shipping-last-name-input"
        />
        <Input
          label="Alamat"
          name="shipping_address.address_1"
          autoComplete="address-line1"
          value={formData["shipping_address.address_1"]}
          onChange={handleChange}
          required
          data-testid="shipping-address-input"
        />
        <Input
          label="Perusahaan (opsional)"
          name="shipping_address.company"
          value={formData["shipping_address.company"]}
          onChange={handleChange}
          autoComplete="organization"
          data-testid="shipping-company-input"
        />
        <CountrySelect
          name="shipping_address.country_code"
          autoComplete="country"
          region={cart?.region}
          value={formData["shipping_address.country_code"]}
          onChange={handleChange}
          required
          data-testid="shipping-country-select"
        />
        <AddressDropdowns
          prefix="shipping_address."
          defaultProvince={formData["shipping_address.province"] || cart?.shipping_address?.province || ""}
          defaultCity={formData["shipping_address.city"] || cart?.shipping_address?.city || ""}
          defaultPostalCode={formData["shipping_address.postal_code"] || cart?.shipping_address?.postal_code || ""}
          defaultDestinationId={formData["shipping_address.destination_id"] || (cart?.shipping_address?.metadata as any)?.destination_id || (cart?.shipping_address?.metadata as any)?.subdistrict_id || ""}
        />
      </div>
      <div className="my-8">
        <Checkbox
          label="Alamat tagihan sama dengan alamat pengiriman"
          name="same_as_billing"
          checked={checked}
          onChange={onChange}
          data-testid="billing-address-checkbox"
        />
      </div>
      <div className="mb-4 grid grid-cols-1 gap-4 small:grid-cols-2">
        <Input
          label="Email"
          name="email"
          type="email"
          title="Masukkan alamat email yang valid."
          autoComplete="email"
          value={formData.email}
          onChange={handleChange}
          required
          data-testid="shipping-email-input"
        />
        <Input
          label="Nomor telepon"
          name="shipping_address.phone"
          autoComplete="tel"
          value={formData["shipping_address.phone"]}
          onChange={handleChange}
          data-testid="shipping-phone-input"
        />
      </div>
    </>
  )
}

export default ShippingAddress