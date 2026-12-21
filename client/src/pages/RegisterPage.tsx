import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react'
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '../components/ui/Badges'
import { useApp } from '../context/AppContext'
import type { UserRole } from '../types'

export function RegisterPage() {
  const { register, currentUser } = useApp()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<UserRole>('Developer')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    setError('')

    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      const res = await register(name, email, password, role)
      if (res.ok) {
        navigate('/')
      } else {
        setError(res.error || 'Could not create account.')
      }
    } catch {
      setError('Something went wrong while creating your account. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass =
    'w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15'
  const labelClass = 'mb-1 block text-[12px] font-medium text-slate-700'

  return (
    <div className="auth-grid-bg flex min-h-screen flex-col items-center justify-center px-4 py-12 sm:px-6">
      <div className="mb-6 flex items-center gap-2.5">
        <BrandMark size={24} />
        <span className="text-[16px] font-semibold tracking-tight text-slate-900">DevTrack</span>
      </div>

      <div className="w-full max-w-[410px] rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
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
          <h1 className="text-[18px] font-semibold tracking-tight text-slate-900">
            Create your account
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Join your engineering workspace to report and track issues.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="reg-name" className={labelClass}>
              Full name
            </label>
            <input
              id="reg-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (error) setError('')
              }}
              placeholder="e.g., Arjun Mehta"
              autoComplete="name"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="reg-email" className={labelClass}>
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (error) setError('')
              }}
              placeholder="arjun@devtrack.io"
              autoComplete="email"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="reg-role" className={labelClass}>
              Team role
            </label>
            <select
              id="reg-role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className={inputClass}
            >
              <option value="Developer">Developer</option>
              <option value="Lead">Team Lead</option>
              <option value="Reviewer">QA / Reviewer</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-password" className={labelClass}>
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder="Min. 6 chars"
                  autoComplete="new-password"
                  className={`${inputClass} pr-9`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="reg-confirm" className={labelClass}>
                Confirm
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                value={confirm}
                onChange={(e) => {
                  setConfirm(e.target.value)
                  if (error) setError('')
                }}
                placeholder="Repeat password"
                autoComplete="new-password"
                className={inputClass}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 flex w-full items-center justify-center gap-2 rounded-md bg-slate-900 px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Creating account...
              </>
            ) : (
              <>
                Create account
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-[12.5px] text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-blue-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
