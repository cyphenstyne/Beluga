import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  RiAddLine,
  RiAlertLine,
  RiAwardLine,
  RiCheckLine,
  RiCloseLine,
  RiDeleteBinLine,
  RiExternalLinkLine,
  RiFileCopyLine,
  RiPencilLine,
  RiRestartLine,
  RiSaveLine,
} from '@remixicon/react'
import { toast } from 'sonner'

import { ActionTooltip } from '@/components/shared/ActionTooltip'
import { DatePicker } from '@/components/shared/DatePicker'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { EducationFormDialog } from '@/features/student/profile/EducationFormDialog'
import {
  EMPLOYMENT_STATUS_OPTIONS,
  QUALIFICATION_LABELS,
  calculateAge,
  getCategoryErrorCounts,
  type ProfileCategory,
  type ProfileFieldErrorKey,
  type StudentProfileErrors,
} from '@/features/student/profile/student-profile-data'
import { CertificateFormDialog } from '@/features/student/shared/CertificateFormDialog'
import { useHeaderTabCounts } from '@/components/header-tabs'
import { ROUTES } from '@/routes/route-registry'
import type { Address } from '@/types/common'
import type {
  StudentCertificate,
  StudentEducationEntry,
  StudentProfile,
} from '@/types/student'
import { FAST_TRANSITION } from '@/lib/motion'

type AddressKind = 'present' | 'permanent'
type AddressFieldErrors = Partial<Record<keyof Address, string>>

function pickAddressErrors(
  errors: StudentProfileErrors,
  kind: AddressKind,
): AddressFieldErrors {
  if (kind === 'present') {
    return {
      addressLine: errors.presentAddressLine,
      city: errors.presentCity,
      district: errors.presentDistrict,
      state: errors.presentState,
      pincode: errors.presentPincode,
    }
  }
  return {
    addressLine: errors.permanentAddressLine,
    city: errors.permanentCity,
    district: errors.permanentDistrict,
    state: errors.permanentState,
    pincode: errors.permanentPincode,
  }
}

interface AddressFieldsGroupProps {
  idPrefix: AddressKind
  address: Address
  errors: AddressFieldErrors
  disabled?: boolean
  onChange: <K extends keyof Address>(field: K, value: Address[K]) => void
}

function AddressFieldsGroup({
  idPrefix,
  address,
  errors,
  disabled = false,
  onChange,
}: AddressFieldsGroupProps) {
  const isRequired = !disabled

  return (
    <FieldGroup>
      <Field data-invalid={Boolean(errors.addressLine)}>
        <FieldLabel htmlFor={`student-${idPrefix}-address-line`}>
          Address Line
        </FieldLabel>
        <Input
          id={`student-${idPrefix}-address-line`}
          value={address.addressLine}
          onChange={(event) => onChange('addressLine', event.target.value)}
          placeholder="Street, apartment, or locality"
          aria-invalid={Boolean(errors.addressLine)}
          disabled={disabled}
          required={isRequired}
        />
        <FieldError>{errors.addressLine}</FieldError>
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field data-invalid={Boolean(errors.city)}>
          <FieldLabel htmlFor={`student-${idPrefix}-city`}>City</FieldLabel>
          <Input
            id={`student-${idPrefix}-city`}
            value={address.city}
            onChange={(event) => onChange('city', event.target.value)}
            aria-invalid={Boolean(errors.city)}
            disabled={disabled}
            required={isRequired}
          />
          <FieldError>{errors.city}</FieldError>
        </Field>

        <Field data-invalid={Boolean(errors.district)}>
          <FieldLabel htmlFor={`student-${idPrefix}-district`}>
            District
          </FieldLabel>
          <Input
            id={`student-${idPrefix}-district`}
            value={address.district}
            onChange={(event) => onChange('district', event.target.value)}
            aria-invalid={Boolean(errors.district)}
            disabled={disabled}
            required={isRequired}
          />
          <FieldError>{errors.district}</FieldError>
        </Field>

        <Field data-invalid={Boolean(errors.state)}>
          <FieldLabel htmlFor={`student-${idPrefix}-state`}>State</FieldLabel>
          <Input
            id={`student-${idPrefix}-state`}
            value={address.state}
            onChange={(event) => onChange('state', event.target.value)}
            aria-invalid={Boolean(errors.state)}
            disabled={disabled}
            required={isRequired}
          />
          <FieldError>{errors.state}</FieldError>
        </Field>

        <Field data-invalid={Boolean(errors.pincode)}>
          <FieldLabel htmlFor={`student-${idPrefix}-pincode`}>
            Pincode
          </FieldLabel>
          <Input
            id={`student-${idPrefix}-pincode`}
            value={address.pincode}
            onChange={(event) => onChange('pincode', event.target.value)}
            aria-invalid={Boolean(errors.pincode)}
            disabled={disabled}
            required={isRequired}
          />
          <FieldError>{errors.pincode}</FieldError>
        </Field>
      </div>
    </FieldGroup>
  )
}

interface ProfileFormSectionsProps {
  profile: StudentProfile
  certificates: StudentCertificate[]
  errors: StudentProfileErrors
  activeTab: ProfileCategory
  onTabChange: (tab: ProfileCategory) => void
  isDirty: boolean
  errorAlertVisible: boolean
  onDismissErrorAlert: () => void
  onUpdateField: <K extends keyof StudentProfile>(
    field: K,
    value: StudentProfile[K],
    errorKey?: ProfileFieldErrorKey,
  ) => void
  onUpdateAddress: <K extends keyof Address>(
    kind: AddressKind,
    field: K,
    value: Address[K],
  ) => void
  onToggleSameAsPresent: (checked: boolean) => void
  onAddEducation: (entry: Omit<StudentEducationEntry, 'id'>) => void
  onUpdateEducationEntry: (
    id: string,
    patch: Omit<StudentEducationEntry, 'id'>,
  ) => void
  onRemoveEducationEntry: (id: string) => void
  onAddCertificate: (cert: Omit<StudentCertificate, 'id' | 'source'>) => void
  onUpdateCertificate: (
    id: string,
    cert: Omit<StudentCertificate, 'id' | 'source'>,
  ) => void
  onRemoveCertificate: (id: string) => void
  onSave: () => void
  onReset: () => void
}

export function ProfileFormSections({
  profile,
  certificates,
  errors,
  isDirty,
  errorAlertVisible,
  onDismissErrorAlert,
  onUpdateField,
  onUpdateAddress,
  onToggleSameAsPresent,
  onAddEducation,
  onUpdateEducationEntry,
  onRemoveEducationEntry,
  onAddCertificate,
  onUpdateCertificate,
  onRemoveCertificate,
  onSave,
  onReset,
}: ProfileFormSectionsProps) {
  const [copiedId, setCopiedId] = useState(false)
  const [copiedErrors, setCopiedErrors] = useState(false)
  const [educationDialogOpen, setEducationDialogOpen] = useState(false)
  const [editingEducation, setEditingEducation] =
    useState<StudentEducationEntry | null>(null)
  const [certDialogOpen, setCertDialogOpen] = useState(false)
  const [editingCert, setEditingCert] = useState<StudentCertificate | null>(
    null,
  )

  const errorMessages = Object.values(errors).filter((msg): msg is string =>
    Boolean(msg),
  )
  const categoryErrors = getCategoryErrorCounts(errors)
  useHeaderTabCounts(ROUTES.student.profile, categoryErrors)
  const age = calculateAge(profile.dateOfBirth)
  const externalCertificates = certificates.filter(
    (c) => c.source === 'EXTERNAL',
  )

  const handleCopyStudentId = async () => {
    try {
      await navigator.clipboard.writeText(profile.id)
      setCopiedId(true)
      toast.success(`Copied Student ID "${profile.id}".`)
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
              closeLabel="Close profile validation alert"
            >
              <RiAlertLine />
              <AlertTitle>
                Please fix {errorMessages.length} profile{' '}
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

      {/* Section 1: Personal Information */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="flex flex-col space-y-1.5">
          <h3 className="text-base font-semibold">Personal Information</h3>
          <p className="text-sm text-muted-foreground">
            Your identity, date of birth, and phone numbers.
          </p>
          <div className="pt-2">
            <div className="inline-flex items-center gap-1.5 rounded-md border bg-muted/40 px-2.5 py-1 text-xs font-mono text-muted-foreground">
              <span className="truncate max-w-[190px]">{profile.id}</span>
              <ActionTooltip label="Copy Student ID">
                <button
                  type="button"
                  onClick={handleCopyStudentId}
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
                <FieldLabel htmlFor="student-full-name">Full Name</FieldLabel>
                <Input
                  id="student-full-name"
                  value={profile.name}
                  onChange={(event) =>
                    onUpdateField('name', event.target.value, 'name')
                  }
                  placeholder="Enter your full name"
                  aria-invalid={Boolean(errors.name)}
                  required
                />
                <FieldError>{errors.name}</FieldError>
              </Field>

              <Field data-invalid={Boolean(errors.dateOfBirth)}>
                <FieldLabel htmlFor="student-dob">
                  Date of Birth{' '}
                  {age !== null ? (
                    <span className="font-normal text-muted-foreground">
                      ({age} yrs)
                    </span>
                  ) : null}
                </FieldLabel>
                <DatePicker
                  id="student-dob"
                  value={profile.dateOfBirth}
                  onChange={(nextValue) =>
                    onUpdateField('dateOfBirth', nextValue, 'dateOfBirth')
                  }
                  disableFuture
                />
                <FieldError>{errors.dateOfBirth}</FieldError>
              </Field>

              <Field data-invalid={Boolean(errors.primaryPhone)}>
                <FieldLabel htmlFor="student-primary-phone">
                  Primary Phone
                </FieldLabel>
                <Input
                  id="student-primary-phone"
                  type="tel"
                  value={profile.primaryPhone}
                  onChange={(event) =>
                    onUpdateField(
                      'primaryPhone',
                      event.target.value,
                      'primaryPhone',
                    )
                  }
                  placeholder="+91-9876543210"
                  aria-invalid={Boolean(errors.primaryPhone)}
                  required
                />
                <FieldError>{errors.primaryPhone}</FieldError>
              </Field>

              <Field data-invalid={Boolean(errors.secondaryPhone)}>
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel htmlFor="student-secondary-phone">
                    Secondary Phone (Optional)
                  </FieldLabel>
                  {profile.secondaryPhone ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() =>
                        onUpdateField('secondaryPhone', null, 'secondaryPhone')
                      }
                      className="h-auto px-1.5 py-0.5 text-xs text-muted-foreground"
                    >
                      <RiCloseLine className="size-3.5" />
                      Clear
                    </Button>
                  ) : null}
                </div>
                <Input
                  id="student-secondary-phone"
                  type="tel"
                  value={profile.secondaryPhone ?? ''}
                  onChange={(event) =>
                    onUpdateField(
                      'secondaryPhone',
                      event.target.value || null,
                      'secondaryPhone',
                    )
                  }
                  placeholder="Optional backup number"
                  aria-invalid={Boolean(errors.secondaryPhone)}
                />
                <FieldError>{errors.secondaryPhone}</FieldError>
              </Field>
            </div>
          </FieldGroup>
        </div>
      </div>

      <Separator />

      {/* Section 2: Education & Certifications */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="flex flex-col space-y-1.5">
          <h3 className="text-base font-semibold">
            Education & Certifications
          </h3>
          <p className="text-sm text-muted-foreground">
            Manage your academic history and external credentials.
          </p>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-sm font-medium">Education History</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingEducation(null)
                  setEducationDialogOpen(true)
                }}
              >
                <RiAddLine />
                Add Education
              </Button>
            </div>

            {profile.educations.length === 0 ? (
              <div className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                No education records added yet.
              </div>
            ) : (
              <div className="divide-y rounded-lg border">
                {profile.educations.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {entry.institution}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {QUALIFICATION_LABELS[entry.qualification]} ·{' '}
                        {entry.fieldOfStudy} · {entry.startYear} -{' '}
                        {entry.endYear}
                        {entry.gradeOrPercentage
                          ? ` · ${entry.gradeOrPercentage}`
                          : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => {
                          setEditingEducation(entry)
                          setEducationDialogOpen(true)
                        }}
                      >
                        <RiPencilLine className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => onRemoveEducationEntry(entry.id)}
                      >
                        <RiDeleteBinLine className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <FieldError>{errors.educations}</FieldError>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-sm font-medium">
                External Certifications
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingCert(null)
                  setCertDialogOpen(true)
                }}
              >
                <RiAddLine />
                Add Certification
              </Button>
            </div>

            {externalCertificates.length === 0 ? (
              <div className="rounded-lg border border-dashed px-4 py-5 text-center text-sm text-muted-foreground">
                No external certifications added yet.
              </div>
            ) : (
              <div className="divide-y rounded-lg border">
                {externalCertificates.map((cert) => (
                  <div
                    key={cert.id}
                    className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <RiAwardLine className="size-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {cert.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {cert.issuer} · {cert.issuedAt}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {cert.credentialUrl ? (
                        <a
                          href={cert.credentialUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                        >
                          <RiExternalLinkLine className="size-3.5" />
                        </a>
                      ) : null}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => {
                          setEditingCert(cert)
                          setCertDialogOpen(true)
                        }}
                      >
                        <RiPencilLine className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => onRemoveCertificate(cert.id)}
                      >
                        <RiDeleteBinLine className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Separator />

      {/* Section 3: Employment & Career */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="flex flex-col space-y-1.5">
          <h3 className="text-base font-semibold">Employment & Career</h3>
          <p className="text-sm text-muted-foreground">
            Your current status, target role, and employer if applicable.
          </p>
        </div>

        <div className="lg:col-span-2">
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.employmentStatus)}>
                <FieldLabel htmlFor="student-employment-status">
                  Employment Status
                </FieldLabel>
                <Select
                  value={profile.employmentStatus}
                  onValueChange={(value) => {
                    if (value) {
                      onUpdateField(
                        'employmentStatus',
                        value,
                        'employmentStatus',
                      )
                    }
                  }}
                >
                  <SelectTrigger
                    id="student-employment-status"
                    className="w-full"
                    aria-invalid={Boolean(errors.employmentStatus)}
                  >
                    <SelectValue placeholder="Select employment status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectLabel>Status</SelectLabel>
                      {EMPLOYMENT_STATUS_OPTIONS.map((status) => (
                        <SelectItem key={status} value={status}>
                          {status}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <FieldError>{errors.employmentStatus}</FieldError>
              </Field>

              <Field data-invalid={Boolean(errors.currentRole)}>
                <FieldLabel htmlFor="student-current-role">
                  Current / Target Role
                </FieldLabel>
                <Input
                  id="student-current-role"
                  value={profile.currentRole}
                  onChange={(event) =>
                    onUpdateField(
                      'currentRole',
                      event.target.value,
                      'currentRole',
                    )
                  }
                  placeholder="e.g. Backend Developer"
                  aria-invalid={Boolean(errors.currentRole)}
                />
                <FieldError>{errors.currentRole}</FieldError>
              </Field>
            </div>

            <Field>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="student-employer">
                  Employer (Optional)
                </FieldLabel>
                {profile.employer ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => onUpdateField('employer', null)}
                    className="h-auto px-1.5 py-0.5 text-xs text-muted-foreground"
                  >
                    <RiCloseLine className="size-3.5" />
                    Clear
                  </Button>
                ) : null}
              </div>
              <Input
                id="student-employer"
                value={profile.employer ?? ''}
                onChange={(event) =>
                  onUpdateField('employer', event.target.value || null)
                }
                placeholder="Leave blank if studying full-time"
              />
              <FieldDescription>
                Students with a future graduation year cannot be marked as
                Employed.
              </FieldDescription>
            </Field>
          </FieldGroup>
        </div>
      </div>

      <Separator />

      {/* Section 4: Addresses */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="flex flex-col space-y-1.5">
          <h3 className="text-base font-semibold">Addresses</h3>
          <p className="text-sm text-muted-foreground">
            Your present and permanent residential addresses.
          </p>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="space-y-3">
            <Label className="text-sm font-medium">Present Address</Label>
            <AddressFieldsGroup
              idPrefix="present"
              address={profile.presentAddress}
              errors={pickAddressErrors(errors, 'present')}
              onChange={(field, value) =>
                onUpdateAddress('present', field, value)
              }
            />
          </div>

          <div className="flex items-center gap-2 rounded-lg border bg-muted/20 px-3 py-2.5">
            <Checkbox
              id="student-same-as-present"
              checked={profile.sameAsPresentAddress}
              onCheckedChange={(checked) =>
                onToggleSameAsPresent(Boolean(checked))
              }
            />
            <Label
              htmlFor="student-same-as-present"
              className="cursor-pointer text-sm font-normal"
            >
              Permanent address is the same as present address
            </Label>
          </div>

          {!profile.sameAsPresentAddress ? (
            <div className="space-y-3">
              <Label className="text-sm font-medium">Permanent Address</Label>
              <AddressFieldsGroup
                idPrefix="permanent"
                address={profile.permanentAddress}
                errors={pickAddressErrors(errors, 'permanent')}
                onChange={(field, value) =>
                  onUpdateAddress('permanent', field, value)
                }
              />
            </div>
          ) : null}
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

      <EducationFormDialog
        open={educationDialogOpen}
        onOpenChange={(nextOpen) => {
          setEducationDialogOpen(nextOpen)
          if (!nextOpen) setEditingEducation(null)
        }}
        initialEntry={editingEducation}
        onSave={(entry) => {
          if (editingEducation) {
            onUpdateEducationEntry(editingEducation.id, entry)
          } else {
            onAddEducation(entry)
          }
          setEditingEducation(null)
        }}
      />

      <CertificateFormDialog
        open={certDialogOpen}
        onOpenChange={(nextOpen) => {
          setCertDialogOpen(nextOpen)
          if (!nextOpen) setEditingCert(null)
        }}
        initialCertificate={editingCert}
        onSave={(cert) => {
          if (editingCert) {
            onUpdateCertificate(editingCert.id, cert)
          } else {
            onAddCertificate(cert)
          }
          setEditingCert(null)
        }}
      />
    </form>
  )
}
