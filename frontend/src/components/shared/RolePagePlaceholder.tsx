import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

interface RolePagePlaceholderProps {
  role: 'Student' | 'Course Provider' | 'Admin'
  title: string
  description: string
}

export function RolePagePlaceholder({
  role,
  title,
  description,
}: RolePagePlaceholderProps) {
  return (
    <div className="px-4 lg:px-6">
      <Card>
        <CardHeader>
          <CardDescription>{role}</CardDescription>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
      </Card>
    </div>
  )
}
