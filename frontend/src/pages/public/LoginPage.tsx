import { LoginForm } from '@/components/login-form'
import { AuthSplitLayout } from '@/features/auth/AuthSplitLayout'

export default function LoginPage() {
  return (
    <AuthSplitLayout coverAlt="Skill-Track login cover">
      <LoginForm />
    </AuthSplitLayout>
  )
}
