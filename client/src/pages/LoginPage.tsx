import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Gauge,
  Loader2,
  ShieldCheck,
} from 'lucide-react'
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '../components/ui/Badges'
import { useApp } from '../context/AppContext'

export function LoginPage() {
  const { login, currentUser } = useApp()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    setError('')
    setSubmitting(true)
    try {
      const res = await login(email, password)
      if (res.ok) {
        navigate('/')
      } else {
        setError(res.error || 'Unable to sign in.')
      }
    } catch {
      setError('Something went wrong while signing in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const fillDemo = () => {
    setEmail('pratik@devtrack.io')
    setPassword('devtrack123')
    setError('')
  }

  return (
    <div className="auth-grid-bg flex min-h-screen flex-col lg:flex-row">
      {/* Left Context Panel */}
      <div className="hidden flex-col justify-between border-r border-slate-200 bg-white/80 p-10 backdrop-blur-[2px] lg:flex lg:w-[44%] xl:w-[42%]">
        <div className="flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-slate-900">
          <BrandMark size={24} />
          <span>DevTrack</span>
        </div>

        <div className="max-w-md space-y-6">
          <div>
            <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-slate-900">
              Focused issue tracking for small software teams.
            </h1>
            <p className="mt-3 text-[14px] leading-relaxed text-slate-600">
              Organize projects, track bugs from Todo to Done, and surface overdue work automatically using transparent priority rules.
            </p>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-5">
            <div className="flex items-start gap-3">
              <Gauge className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
              <div>
                <p className="text-[13px] font-medium text-slate-900">Rule-based Priority Engine</p>
                <p className="text-[12.5px] text-slate-500">
                  Scores urgency from severity, issue age, and due dates—never a black box.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
              <div>
                <p className="text-[13px] font-medium text-slate-900">Structured workflow &amp; ownership</p>
                <p className="text-[12.5px] text-slate-500">
                  Clear visibility into developer workload across Todo, In Progress, In Review, and Done.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
              <div>
                <p className="text-[13px] font-medium text-slate-900">JWT &amp; validation ready</p>
                <p className="text-[12.5px] text-slate-500">
                  Built to pair cleanly with Express, Mongoose, Zod validation, and bcrypt hashing.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="font-mono text-[11.5px] text-slate-400">
          DevTrack · MERN Issue Tracking Platform
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
        <div className="mb-6 flex items-center gap-2.5 lg:hidden">
          <BrandMark size={24} />
          <span className="text-[16px] font-semibold tracking-tight text-slate-900">DevTrack</span>
        </div>

        <div className="w-full max-w-[390px] rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          {currentUser && (
            <div className="mb-4 flex items-center justify-between gap-2 rounded-md border border-blue-200 bg-blue-50/70 px-3 py-2 text-[12px] text-blue-900">
              <span className="truncate">
                Signed in as <strong>{currentUser.name}</strong>
              </span>
              <Link to="/" className="shrink-0 font-medium text-blue-700 hover:underline">
                Dashboard →
              </Link>
            </div>
          )}

          <div>
            <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
              Sign in to DevTrack
            </h2>
            <p className="mt-1 text-[13px] text-slate-500">
              Enter your workspace credentials to continue.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="mb-1 block text-[12px] font-medium text-slate-700"
              >
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (error) setError('')
                }}
                placeholder="you@devtrack.io"
                autoComplete="email"
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1 block text-[12px] font-medium text-slate-700"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full rounded-md border border-slate-200 bg-white py-2 pl-3 pr-9 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-slate-900 px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-500">
                  Demo Account Credentials
                </p>
                <p className="truncate font-mono text-[11.5px] text-slate-700">
                  pratik@devtrack.io
                </p>
                <p className="font-mono text-[11px] text-slate-500">
                  Password: <span className="text-slate-700">devtrack123</span>
                </p>
              </div>
              <button
                type="button"
                onClick={fillDemo}
                className="shrink-0 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11.5px] font-medium text-slate-700 hover:bg-slate-100"
              >
                Fill
              </button>
            </div>
          </div>

          <p className="mt-5 text-center text-[12.5px] text-slate-500">
            New to the team?{' '}
            <Link to="/register" className="font-medium text-blue-700 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
