import { useState, type FormEvent } from 'react'
import type { AppRoute } from './Navbar'

interface SignInPageProps {
  onNavigate: (route: AppRoute) => void
}

export function SignInPage({ onNavigate }: SignInPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#d5d6da] px-6 pt-24 pb-12 text-[#1e1e24]">
      <section className="w-full max-w-md rounded-2xl border border-zinc-900/15 bg-white p-8 shadow-lg shadow-zinc-900/5 sm:p-10">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
            Sign in to Beluga
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Enter your account credentials to continue
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="signin-email"
              className="mb-1.5 block text-sm font-medium text-zinc-800"
            >
              Email
            </label>
            <input
              id="signin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setSubmitted(false)
              }}
              placeholder="you@beluga.app"
              className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 transition-colors focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="signin-password"
              className="mb-1.5 block text-sm font-medium text-zinc-800"
            >
              Password
            </label>
            <input
              id="signin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setSubmitted(false)
              }}
              placeholder="••••••••"
              className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 transition-colors focus:border-zinc-900 focus:outline-none"
            />
          </div>

          {submitted && (
            <p className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-center text-xs text-zinc-700">
              Sign-in request prepared for {email}.
            </p>
          )}

          <button
            type="submit"
            className="w-full cursor-pointer rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            Sign in
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="cursor-pointer text-xs font-medium text-zinc-600 underline-offset-4 transition-colors hover:text-zinc-900 hover:underline"
          >
            Back to home
          </button>
        </div>
      </section>
    </main>
  )
}
