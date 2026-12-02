import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { AppLayout } from '@/layouts/AppLayout'
import { PublicLayout } from '@/layouts/PublicLayout'
import { ROUTES } from '@/routes/paths'

const LandingPage = lazy(() => import('@/pages/public/LandingPage'))
const LoginPage = lazy(() => import('@/pages/public/LoginPage'))
const RegisterPage = lazy(() => import('@/pages/public/RegisterPage'))

const StudentCoursesPage = lazy(() => import('@/pages/student/CoursesPage'))
const StudentHelperAiPage = lazy(() => import('@/pages/student/HelperAiPage'))
const StudentDashboardPage = lazy(() => import('@/pages/student/DashboardPage'))
const StudentProfilePage = lazy(() => import('@/pages/student/ProfilePage'))
const StudentAllRolesPage = lazy(() => import('@/pages/student/AllRolesPage'))

const ProviderCoursesPage = lazy(() => import('@/pages/provider/CoursesPage'))
const ProviderTrainersPage = lazy(() => import('@/pages/provider/TrainersPage'))
const ProviderAllRolesPage = lazy(() => import('@/pages/provider/AllRolesPage'))
const ProviderProfilePage = lazy(() => import('@/pages/provider/ProfilePage'))

const AdminPendingReviewPage = lazy(
  () => import('@/pages/admin/PendingReviewPage'),
)
const AdminKickedPage = lazy(() => import('@/pages/admin/KickedPage'))
const AdminStudentsPage = lazy(() => import('@/pages/admin/StudentsPage'))
const AdminCourseProvidersPage = lazy(
  () => import('@/pages/admin/CourseProvidersPage'),
)

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="min-h-svh bg-background" />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path={ROUTES.public.home} element={<LandingPage />} />
            <Route path={ROUTES.public.login} element={<LoginPage />} />
            <Route path={ROUTES.public.register} element={<RegisterPage />} />
          </Route>

          <Route element={<AppLayout />}>
            <Route
              path={ROUTES.student.courses}
              element={<StudentCoursesPage />}
            />
            <Route
              path={ROUTES.student.helperAi}
              element={<StudentHelperAiPage />}
            />
            <Route
              path={ROUTES.student.dashboard}
              element={<StudentDashboardPage />}
            />
            <Route
              path={ROUTES.student.profile}
              element={<StudentProfilePage />}
            />
            <Route
              path={ROUTES.student.allRoles}
              element={<StudentAllRolesPage />}
            />

            <Route
              path={ROUTES.provider.courses}
              element={<ProviderCoursesPage />}
            />
            <Route
              path={ROUTES.provider.trainers}
              element={<ProviderTrainersPage />}
            />
            <Route
              path={ROUTES.provider.allRoles}
              element={<ProviderAllRolesPage />}
            />
            <Route
              path={ROUTES.provider.profile}
              element={<ProviderProfilePage />}
            />

            <Route
              path={ROUTES.admin.pendingReview}
              element={<AdminPendingReviewPage />}
            />
            <Route path={ROUTES.admin.kicked} element={<AdminKickedPage />} />
            <Route
              path={ROUTES.admin.students}
              element={<AdminStudentsPage />}
            />
            <Route
              path={ROUTES.admin.courseProviders}
              element={<AdminCourseProvidersPage />}
            />
          </Route>

          <Route path="*" element={<Navigate to={ROUTES.public.home} replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
