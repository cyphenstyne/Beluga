import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  RiAlertLine,
  RiCheckLine,
  RiExternalLinkLine,
  RiFileCopyLine,
  RiRestartLine,
  RiSaveLine,
} from '@remixicon/react'
import { toast } from 'sonner'

import { ActionTooltip } from '@/components/shared/ActionTooltip'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import {
  PROVIDER_TYPE_OPTIONS,
  getProviderCategoryErrorCounts,
  type ProviderProfileCategory,
  type ProviderProfileErrorKey,
  type ProviderProfileErrors,
} from '@/features/provider/profile/provider-profile-data'
import { isSafeHttpUrl } from '@/lib/utils'
import { useHeaderTabCounts } from '@/components/header-tabs'
import { FAST_TRANSITION } from '@/lib/motion'
import { ROUTES } from '@/routes/route-registry'
import type { Address, ProviderType } from '@/types/common'
import type { ProviderProfile } from '@/types/provider'

interface ProviderProfileFormSectionsProps {
  profile: ProviderProfile
  errors: ProviderProfileErrors
  activeTab: ProviderProfileCategory
  onTabChange: (tab: ProviderProfileCategory) => void
  isDirty: boolean
  errorAlertVisible: boolean
  onDismissErrorAlert: () => void
  onUpdateField: <K extends keyof ProviderProfile>(
    field: K,
    value: ProviderProfile[K],
    errorKey?: ProviderProfileErrorKey,
  ) => void
  onUpdateAddressField: <K extends keyof Address>(
    field: K,
    value: Address[K],
  ) => void
  onSave: () => void
  onReset: () => void
}

export function ProviderProfileFormSections({
  profile,
  errors,
  isDirty,
  errorAlertVisible,
  onDismissErrorAlert,
  onUpdateField,
  onUpdateAddressField,
  onSave,
  onReset,
}: ProviderProfileFormSectionsProps) {
  const [copiedId, setCopiedId] = useState(false)
  const [copiedErrors, setCopiedErrors] = useState(false)

  const errorMessages = Object.values(errors).filter((msg): msg is string =>
    Boolean(msg),
  )
  const categoryErrors = getProviderCategoryErrorCounts(errors)
  useHeaderTabCounts(ROUTES.provider.profile, categoryErrors)

  const handleCopyProviderId = async () => {
    try {
      await navigator.clipboard.writeText(profile.id)
      setCopiedId(true)
      toast.success(`Copied Provider ID "${profile.id}".`)
      setTimeout(() => setCopiedId(false), 2000)
    } catch {
      toast.error('Clipboard copy failed.')
    }
  }

  const handleCopyErrors = async () => {
    try {
      await navigator.clipboard.writeText(errorMessages.join(' | '))
      setCopiedErrors(true)
      toast.success('Validation issues copied to clipboard.')
      setTimeout(() => setCopiedErrors(false), 2000)
    } catch {
      toast.error('Clipboard copy failed.')
    }
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    onSave()
  }

  const hasSafeWebsiteUrl = isSafeHttpUrl(profile.websiteUrl)

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-1 flex-col gap-6 pb-8"
      noValidate
    >
      <AnimatePresence initial={false}>
        {errorAlertVisible && errorMessages.length > 0 ? (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={FAST_TRANSITION}
          >
            <Alert
              variant="destructive"
              onClose={onDismissErrorAlert}
              closeLabel="Close provider validation alert"
            >
              <RiAlertLine />
              <AlertTitle>
                Please fix {errorMessages.length} provider profile{' '}
                {errorMessages.length === 1 ? 'field' : 'fields'}
              </AlertTitle>
              <AlertDescription className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span>{errorMessages.join(' | ')}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handleCopyErrors}
                  className="shrink-0"
                >
                  {copiedErrors ? <RiCheckLine /> : <RiFileCopyLine />}
                  {copiedErrors ? 'Copied' : 'Copy'}
                </Button>
              </AlertDescription>
            </Alert>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Section 1: Organization Details */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="flex flex-col space-y-1.5">
          <h3 className="text-base font-semibold">Organization Details</h3>
          <p className="text-sm text-muted-foreground">
            Registered institution name, owner, and provider classification.
          </p>
          <div className="pt-2">
            <div className="inline-flex items-center gap-1.5 rounded-md border bg-muted/40 px-2.5 py-1 text-xs font-mono text-muted-foreground">
              <span>{profile.id}</span>
              <ActionTooltip label="Copy Provider ID">
                <button
                  type="button"
                  onClick={handleCopyProviderId}
                  className="text-foreground hover:text-primary"
                >
                  {copiedId ? (
                    <RiCheckLine className="size-3.5" />
                  ) : (
                    <RiFileCopyLine className="size-3.5" />
                  )}
                </button>
              </ActionTooltip>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.name)}>
                <FieldLabel htmlFor="provider-name">
                  Organization Name
                </FieldLabel>
                <Input
                  id="provider-name"
                  value={profile.name}
                  onChange={(event) =>
                    onUpdateField('name', event.target.value, 'name')
                  }
                  placeholder="Enter organization name"
                  aria-invalid={Boolean(errors.name)}
                  required
                />
                <FieldError>{errors.name}</FieldError>
              </Field>

              <Field data-invalid={Boolean(errors.ownerName)}>
                <FieldLabel htmlFor="provider-owner-name">
                  Owner / Lead Name
                </FieldLabel>
                <Input
                  id="provider-owner-name"
                  value={profile.ownerName}
                  onChange={(event) =>
                    onUpdateField('ownerName', event.target.value, 'ownerName')
                  }
                  placeholder="Enter owner name"
                  aria-invalid={Boolean(errors.ownerName)}
                  required
                />
                <FieldError>{errors.ownerName}</FieldError>
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="provider-type">Provider Type</FieldLabel>
              <Select
                value={profile.providerType}
                onValueChange={(value) => {
                  if (value === 'PRIVATE' || value === 'GOVERNMENT') {
                    onUpdateField('providerType', value as ProviderType)
                  }
                }}
              >
                <SelectTrigger id="provider-type" className="w-full sm:w-72">
                  <SelectValue placeholder="Select provider type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Classification</SelectLabel>
                    {PROVIDER_TYPE_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </FieldGroup>
        </div>
      </div>

      <Separator />

      {/* Section 2: Contact & Website */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="flex flex-col space-y-1.5">
          <h3 className="text-base font-semibold">Contact & Website</h3>
          <p className="text-sm text-muted-foreground">
            Phone numbers and official website URL shown to students.
          </p>
        </div>

        <div className="lg:col-span-2">
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.primaryPhone)}>
                <FieldLabel htmlFor="provider-primary-phone">
                  Primary Phone
                </FieldLabel>
                <Input
                  id="provider-primary-phone"
                  type="tel"
                  value={profile.primaryPhone}
                  onChange={(event) =>
                    onUpdateField(
                      'primaryPhone',
                      event.target.value,
                      'primaryPhone',
                    )
                  }
                  placeholder="+91-9830011223"
                  aria-invalid={Boolean(errors.primaryPhone)}
                  required
                />
                <FieldError>{errors.primaryPhone}</FieldError>
              </Field>

              <Field data-invalid={Boolean(errors.secondaryPhone)}>
                <FieldLabel htmlFor="provider-secondary-phone">
                  Secondary Phone (Optional)
                </FieldLabel>
                <Input
                  id="provider-secondary-phone"
                  type="tel"
                  value={profile.secondaryPhone ?? ''}
                  onChange={(event) =>
                    onUpdateField(
                      'secondaryPhone',
                      event.target.value || null,
                      'secondaryPhone',
                    )
                  }
                  placeholder="Optional support phone"
                  aria-invalid={Boolean(errors.secondaryPhone)}
                />
                <FieldError>{errors.secondaryPhone}</FieldError>
              </Field>
            </div>

            <Field data-invalid={Boolean(errors.websiteUrl)}>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="provider-website">Website URL</FieldLabel>
                {hasSafeWebsiteUrl ? (
                  <a
                    href={profile.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                  >
                    Visit
                    <RiExternalLinkLine className="size-3.5" />
                  </a>
                ) : null}
              </div>
              <Input
                id="provider-website"
                type="url"
                value={profile.websiteUrl}
                onChange={(event) =>
                  onUpdateField('websiteUrl', event.target.value, 'websiteUrl')
                }
                placeholder="https://academy.example.com"
                aria-invalid={Boolean(errors.websiteUrl)}
              />
              <FieldDescription>
                Must start with http:// or https://
              </FieldDescription>
              <FieldError>{errors.websiteUrl}</FieldError>
            </Field>
          </FieldGroup>
        </div>
      </div>

      <Separator />

      {/* Section 3: Campus & Office Address */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="flex flex-col space-y-1.5">
          <h3 className="text-base font-semibold">Campus & Address</h3>
          <p className="text-sm text-muted-foreground">
            Registered headquarters or training center location.
          </p>
        </div>

        <div className="lg:col-span-2">
          <FieldGroup>
            <Field data-invalid={Boolean(errors.addressLine)}>
              <FieldLabel htmlFor="provider-address-line">
                Address Line
              </FieldLabel>
              <Input
                id="provider-address-line"
                value={profile.address.addressLine}
                onChange={(event) =>
                  onUpdateAddressField('addressLine', event.target.value)
                }
                placeholder="Street, building, or tech park"
                aria-invalid={Boolean(errors.addressLine)}
                required
              />
              <FieldError>{errors.addressLine}</FieldError>
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.city)}>
                <FieldLabel htmlFor="provider-city">City</FieldLabel>
                <Input
                  id="provider-city"
                  value={profile.address.city}
                  onChange={(event) =>
                    onUpdateAddressField('city', event.target.value)
                  }
                  aria-invalid={Boolean(errors.city)}
                  required
                />
                <FieldError>{errors.city}</FieldError>
              </Field>

              <Field data-invalid={Boolean(errors.district)}>
                <FieldLabel htmlFor="provider-district">District</FieldLabel>
                <Input
                  id="provider-district"
                  value={profile.address.district}
                  onChange={(event) =>
                    onUpdateAddressField('district', event.target.value)
                  }
                  aria-invalid={Boolean(errors.district)}
                  required
                />
                <FieldError>{errors.district}</FieldError>
              </Field>

              <Field data-invalid={Boolean(errors.state)}>
                <FieldLabel htmlFor="provider-state">State</FieldLabel>
                <Input
                  id="provider-state"
                  value={profile.address.state}
                  onChange={(event) =>
                    onUpdateAddressField('state', event.target.value)
                  }
                  aria-invalid={Boolean(errors.state)}
                  required
                />
                <FieldError>{errors.state}</FieldError>
              </Field>

              <Field data-invalid={Boolean(errors.pincode)}>
                <FieldLabel htmlFor="provider-pincode">Pincode</FieldLabel>
                <Input
                  id="provider-pincode"
                  value={profile.address.pincode}
                  onChange={(event) =>
                    onUpdateAddressField('pincode', event.target.value)
                  }
                  aria-invalid={Boolean(errors.pincode)}
                  required
                />
                <FieldError>{errors.pincode}</FieldError>
              </Field>
            </div>
          </FieldGroup>
        </div>
      </div>

      <Separator />

      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onReset}
          disabled={!isDirty}
        >
          <RiRestartLine />
          Reset
        </Button>
        <Button type="submit" disabled={!isDirty}>
          <RiSaveLine />
          Save Changes
        </Button>
      </div>
    </form>
  )
}
