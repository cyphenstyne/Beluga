import { SignupForm } from '@/components/signup-form'
import { AuthSplitLayout } from '@/features/auth/AuthSplitLayout'

export default function RegisterPage() {
  return (
    <AuthSplitLayout coverAlt="Skill-Track registration cover">
      <SignupForm />
    </AuthSplitLayout>
  )
}
