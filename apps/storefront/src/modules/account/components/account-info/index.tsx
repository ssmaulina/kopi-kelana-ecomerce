import { Badge, Button, clx } from "@modules/common/components/ui"
import { useEffect } from "react"

import useToggleState from "@lib/hooks/use-toggle-state"
import { useFormStatus } from "react-dom"

type AccountInfoProps = {
  label: string
  currentInfo: string | React.ReactNode
  isSuccess?: boolean
  isError?: boolean
  errorMessage?: string
  clearState: () => void
  children?: React.ReactNode
  "data-testid"?: string
  action?: string | ((formData: FormData) => void | Promise<void>)
  onReset?: () => void
  formClassName?: string
  editable?: boolean
}

const SubmitButton = () => {
  const { pending } = useFormStatus()

  return (
    <Button
      isLoading={pending}
      className="w-full small:max-w-[160px]"
      type="submit"
      data-testid="save-button"
    >
      Simpan Perubahan
    </Button>
  )
}

const AccountInfo = ({
  label,
  currentInfo,
  isSuccess,
  isError,
  clearState,
  errorMessage = "Terjadi kesalahan, silakan coba lagi",
  children,
  "data-testid": dataTestid,
  action,
  onReset,
  formClassName,
  editable = true,
}: AccountInfoProps) => {
  const { state, close, toggle } = useToggleState()

  const handleToggle = () => {
    clearState()
    toggle()
  }

  useEffect(() => {
    if (isSuccess) {
      close()
    }
  }, [isSuccess, close])

  return (
    <div className="text-small-regular relative" data-testid={dataTestid}>
      <div className="flex items-end justify-between">
        <div className="flex flex-col">
          <span className="uppercase text-ui-fg-base font-medium">{label}</span>
          <div className="flex items-center flex-1 basis-0 justify-start gap-x-4 mt-1">
            {typeof currentInfo === "string" ? (
              <span className="font-semibold text-stone-900" data-testid="current-info">
                {currentInfo}
              </span>
            ) : (
              currentInfo
            )}
          </div>
        </div>

        {editable && (
          <div>
            <Button
              variant="secondary"
              className="w-[100px] min-h-[32px] py-1"
              onClick={handleToggle}
              type="button"
              data-testid="edit-button"
              data-active={state}
            >
              {state ? "Batal" : "Ubah"}
            </Button>
          </div>
        )}
      </div>

      {/* Success state */}
      {isSuccess && (
        <div className="mt-3" data-testid="success-message">
          <Badge className="p-2" color="green">
            <span>{label} berhasil diperbarui</span>
          </Badge>
        </div>
      )}

      {/* Error state */}
      {isError && (
        <div className="mt-3" data-testid="error-message">
          <Badge className="p-2" color="red">
            <span>{errorMessage}</span>
          </Badge>
        </div>
      )}

      {/* Edit form - hanya dirender saat state === true agar tidak menimpa tombol di bawahnya */}
      {editable && state && (
        <div className="pt-4">
          <form
            action={action}
            onReset={onReset}
            className={clx("flex flex-col gap-y-2", formClassName)}
          >
            <div>{children}</div>
            <div className="flex items-center justify-end mt-2">
              <SubmitButton />
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default AccountInfo
