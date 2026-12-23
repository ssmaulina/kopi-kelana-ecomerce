"use client"

import React, { useEffect, useActionState } from "react"
import Input from "@modules/common/components/input"
import AccountInfo from "../account-info"
import { HttpTypes } from "@medusajs/types"
import { updateCustomer } from "@lib/data/customer"

type MyInformationProps = {
  customer: HttpTypes.StoreCustomer
}

const ProfileBankAccount: React.FC<MyInformationProps> = ({ customer }) => {
  const [successState, setSuccessState] = React.useState(false)

  const currentBank =
    ((customer.metadata as Record<string, unknown>)?.bank_account as string) || ""

  const updateCustomerBank = async (
    _currentState: Record<string, unknown>,
    formData: FormData
  ) => {
    const bankAccount = (formData.get("bank_account") as string)?.trim() || ""

    try {
      await updateCustomer({
        metadata: {
          ...(customer.metadata || {}),
          bank_account: bankAccount,
        },
      })
      return { success: true, error: null }
    } catch (error) {
      return { success: false, error: String(error) }
    }
  }

  const [state, formAction] = useActionState(updateCustomerBank, {
    error: null as string | null,
    success: false,
  })

  const clearState = () => {
    setSuccessState(false)
  }

  useEffect(() => {
    setSuccessState(state.success)
  }, [state])

  return (
    <AccountInfo
      label="Rekening Bank / E-Wallet (Untuk Refund)"
      currentInfo={currentBank || "Belum diatur"}
      isSuccess={successState}
      isError={!!state.error}
      errorMessage={state.error || undefined}
      clearState={clearState}
      action={formAction}
      data-testid="account-bank-editor"
    >
      <div className="grid grid-cols-1 gap-y-2">
        <Input
          label="Nomor Rekening / E-Wallet (Contoh: BCA 1234567890 a.n. Nama)"
          name="bank_account"
          type="text"
          defaultValue={currentBank}
          data-testid="bank-account-input"
        />
      </div>
    </AccountInfo>
  )
}

export default ProfileBankAccount
