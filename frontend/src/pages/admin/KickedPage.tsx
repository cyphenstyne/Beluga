import { RolePagePlaceholder } from '@/components/shared/RolePagePlaceholder'

export default function AdminKickedPage() {
  return (
    <RolePagePlaceholder
      role="Admin"
      title="Kicked"
      description="Review kicked course providers and students with removal timestamps and reasons, and restore accounts."
    />
  )
}
