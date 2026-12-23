"use client"

import {
  deleteCustomerAddress,
  setDefaultCustomerAddress,
  updateCustomerAddress,
} from "@lib/data/customer"
import useToggleState from "@lib/hooks/use-toggle-state"
import { CheckCircleSolid, PencilSquare as Edit, Trash } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import CountrySelect from "@modules/checkout/components/country-select"
import AddressDropdowns from "@modules/common/components/address-dropdowns"
import { SubmitButton } from "@modules/checkout/components/submit-button"
import Input from "@modules/common/components/input"
import Modal from "@modules/common/components/modal"
import { Button, Heading, Text, clx } from "@modules/common/components/ui"
import Spinner from "@modules/common/icons/spinner"
import React, { useActionState, useEffect, useState } from "react"

type EditAddressProps = {
  region: HttpTypes.StoreRegion
  address: HttpTypes.StoreCustomerAddress
  isActive?: boolean
}

const EditAddress: React.FC<EditAddressProps> = ({
  region,
  address,
  isActive = false,
}) => {
  const [removing, setRemoving] = useState(false)
  const [settingDefault, setSettingDefault] = useState(false)
  const [successState, setSuccessState] = useState(false)
  const { state, open, close: closeModal } = useToggleState(false)

  const isDefault = Boolean(address.is_default_shipping)

  const [formState, formAction] = useActionState(updateCustomerAddress, {
    success: false,
    error: null,
  } as { success: boolean; error: string | null })

  const close = () => {
    setSuccessState(false)
    closeModal()
  }

  useEffect(() => {
    if (successState) {
      close()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [successState])

  useEffect(() => {
    if (formState.success) {
      setSuccessState(true)
    }
  }, [formState])

  const removeAddress = async () => {
    setRemoving(true)
    await deleteCustomerAddress(address.id)
    setRemoving(false)
  }

  const handleSetDefault = async () => {
    setSettingDefault(true)
    await setDefaultCustomerAddress(address.id)
    setSettingDefault(false)
  }

  return (
    <>
      <div
        className={clx(
          "border rounded-rounded p-5 min-h-[220px] h-full w-full flex flex-col justify-between transition-colors",
          {
            "border-amber-900 bg-amber-50/30": isDefault,
            "border-gray-900": isActive && !isDefault,
          }
        )}
        data-testid="address-container"
      >
        <div className="flex flex-col">
          <div className="flex items-start justify-between gap-2">
            <Heading
              className="text-left text-base-semi"
              data-testid="address-name"
            >
              {address.first_name} {address.last_name}
            </Heading>
            {isDefault && (
              <span
                className="inline-flex items-center gap-1 rounded-full bg-amber-900 px-2.5 py-0.5 text-xs font-semibold text-white shrink-0"
                data-testid="default-address-badge"
              >
                <CheckCircleSolid className="w-3.5 h-3.5" />
                Alamat Utama
              </span>
            )}
          </div>
          {address.company && (
            <Text
              className="txt-compact-small text-ui-fg-base"
              data-testid="address-company"
            >
              {address.company}
            </Text>
          )}
          <Text className="flex flex-col text-left text-base-regular mt-2">
            <span data-testid="address-address">
              {address.address_1}
              {address.address_2 && <span>, {address.address_2}</span>}
            </span>
            <span data-testid="address-postal-city">
              {address.postal_code}, {address.city}
            </span>
            <span data-testid="address-province-country">
              {address.province && `${address.province}, `}
              {address.country_code?.toUpperCase()}
            </span>
          </Text>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-4">
          <div className="flex items-center gap-x-4">
            <button
              className="text-small-regular text-ui-fg-base flex items-center gap-x-2"
              onClick={open}
              data-testid="address-edit-button"
            >
              <Edit />
              Edit
            </button>
            <button
              className="text-small-regular text-ui-fg-base flex items-center gap-x-2"
              onClick={removeAddress}
              data-testid="address-delete-button"
            >
              {removing ? <Spinner /> : <Trash />}
              Remove
            </button>
          </div>

          {!isDefault && (
            <button
              type="button"
              onClick={handleSetDefault}
              disabled={settingDefault}
              className="text-xs font-semibold text-amber-900 hover:underline disabled:opacity-50"
              data-testid="set-default-address-button"
            >
              {settingDefault ? "Menyimpan..." : "Jadikan Alamat Utama"}
            </button>
          )}
        </div>
      </div>

      <Modal isOpen={state} close={close} data-testid="edit-address-modal">
        <Modal.Title>
          <Heading className="mb-2">Edit address</Heading>
        </Modal.Title>
        <form action={formAction}>
          <input type="hidden" name="addressId" value={address.id} />
          <Modal.Body>
            <div className="grid grid-cols-1 gap-y-2">
              <div className="grid grid-cols-2 gap-x-2">
                <Input
                  label="First name"
                  name="first_name"
                  required
                  autoComplete="given-name"
                  defaultValue={address.first_name || undefined}
                  data-testid="first-name-input"
                />
                <Input
                  label="Last name (opsional)"
                  name="last_name"
                  autoComplete="family-name"
                  defaultValue={address.last_name || undefined}
                  data-testid="last-name-input"
                />
              </div>
              <Input
                label="Company"
                name="company"
                autoComplete="organization"
                defaultValue={address.company || undefined}
                data-testid="company-input"
              />
              <Input
                label="Address"
                name="address_1"
                required
                autoComplete="address-line1"
                defaultValue={address.address_1 || undefined}
                data-testid="address-1-input"
              />
              <Input
                label="Apartment, suite, etc."
                name="address_2"
                autoComplete="address-line2"
                defaultValue={address.address_2 || undefined}
                data-testid="address-2-input"
              />
              <CountrySelect
                name="country_code"
                region={region}
                required
                autoComplete="country"
                defaultValue={address.country_code || undefined}
                data-testid="country-select"
              />
              <AddressDropdowns
                defaultProvince={address.province || ""}
                defaultCity={address.city || ""}
                defaultPostalCode={address.postal_code || ""}
                defaultDestinationId={(address.metadata as any)?.destination_id || ""}
              />
              <Input
                label="Phone"
                name="phone"
                autoComplete="phone"
                defaultValue={address.phone || undefined}
                data-testid="phone-input"
              />
              <label className="flex items-center gap-2 mt-2 cursor-pointer select-none text-small-regular text-ui-fg-base">
                <input
                  type="checkbox"
                  name="is_default_shipping"
                  defaultChecked={isDefault}
                  className="h-4 w-4 rounded border-ui-border-base accent-amber-900"
                  data-testid="default-shipping-checkbox"
                />
                <span>Jadikan sebagai Alamat Utama</span>
              </label>
            </div>
            {formState.error && (
              <div className="text-rose-500 text-small-regular py-2">
                {formState.error}
              </div>
            )}
          </Modal.Body>
          <Modal.Footer>
            <div className="flex gap-3 mt-6">
              <Button
                type="reset"
                variant="secondary"
                onClick={close}
                className="h-10"
                data-testid="cancel-button"
              >
                Cancel
              </Button>
              <SubmitButton data-testid="save-button">Save</SubmitButton>
            </div>
          </Modal.Footer>
        </form>
      </Modal>
    </>
  )
}

export default EditAddress
