import { RefreshCw, Server } from 'lucide-react'
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, PriorityBadge, StatusBadge } from '../components/ui/Badges'
import { useApp } from '../context/AppContext'
import { API_BASE_URL } from '../services/api'
import type { UserRole } from '../types'

export function ProfilePage() {
  const { currentUser, issues, projects, updateProfile, refreshWorkspace, dataLoading } = useApp()
  const [name, setName] = useState(currentUser?.name || '')
  const [title, setTitle] = useState(currentUser?.title || '')
  const [role, setRole] = useState<UserRole>(currentUser?.role || 'Developer')

  if (!currentUser) return null

  const assignedOpen = issues.filter(
    (i) => i.assigneeId === currentUser.id && i.status !== 'Done'
  )
  const completedCount = issues.filter(
    (i) => i.assigneeId === currentUser.id && i.status === 'Done'
  ).length
  const memberProjects = projects.filter((p) => p.memberIds.includes(currentUser.id)).length

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    updateProfile({ name: name.trim(), title: title.trim(), role })
  }

  const inputClass =
    'w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[13px] text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15'
  const labelClass = 'mb-1 block text-[12px] font-medium text-slate-700'

  return (
    <div className="max-w-4xl space-y-5">
      <div>
        <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">
          Profile &amp; Settings
        </h1>
        <p className="mt-0.5 text-[13px] text-slate-500">
          Manage your account details and review workspace connection settings.
        </p>
      </div>

      {/* Account Header Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-4">
          <Avatar user={currentUser} size="lg" />
          <div>
            <h2 className="text-[16px] font-semibold text-slate-900">{currentUser.name}</h2>
            <p className="text-[13px] text-slate-500">
              {currentUser.email} · {currentUser.role}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-6 text-center">
          <div>
            <p className="font-mono text-[18px] font-semibold text-slate-900 tabular-nums">
              {memberProjects}
            </p>
            <p className="text-[11.5px] text-slate-500">Projects</p>
          </div>
          <div>
            <p className="font-mono text-[18px] font-semibold text-slate-900 tabular-nums">
              {assignedOpen.length}
            </p>
            <p className="text-[11.5px] text-slate-500">Open assigned</p>
          </div>
          <div>
            <p className="font-mono text-[18px] font-semibold text-emerald-700 tabular-nums">
              {completedCount}
            </p>
            <p className="text-[11.5px] text-slate-500">Completed</p>
          </div>
        </div>
      </div>

      {/* Profile Form */}
      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-lg border border-slate-200 bg-white p-5"
      >
        <h2 className="text-[14px] font-semibold text-slate-900">Account Details</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-name" className={labelClass}>
              Full name
            </label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="prof-email" className={labelClass}>
              Email address
            </label>
            <input
              id="prof-email"
              type="email"
              value={currentUser.email}
              disabled
              className="w-full cursor-not-allowed rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-[13px] text-slate-500"
            />
          </div>
          <div>
            <label htmlFor="prof-title" className={labelClass}>
              Job title / focus
            </label>
            <input
              id="prof-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="prof-role" className={labelClass}>
              Workspace role
            </label>
            <select
              id="prof-role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className={inputClass}
            >
              <option value="Lead">Lead</option>
              <option value="Developer">Developer</option>
              <option value="Reviewer">Reviewer</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end border-t border-slate-100 pt-3">
          <button
            type="submit"
            className="rounded-md bg-slate-900 px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-slate-800"
          >
            Save changes
          </button>
        </div>
      </form>

      {/* Assigned Open Issues */}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-3">
          <h2 className="text-[14px] font-semibold text-slate-900">Your Open Issues</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {assignedOpen.length === 0 ? (
            <p className="px-5 py-8 text-center text-[12.5px] text-slate-500">
              You have no open issues assigned right now.
            </p>
          ) : (
            assignedOpen.map((issue) => (
              <Link
                key={issue.id}
                to={`/issues/${issue.id}`}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="font-mono text-[11.5px] font-medium text-slate-500">
                    {issue.key}
                  </span>
                  <span className="truncate text-[13px] font-medium text-slate-900">
                    {issue.title}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={issue.priority} compact />
                  <StatusBadge status={issue.status} />
                </div>
              </Link>
            ))
          )}
        </div>
      </section>

      {/* Live Backend Status */}
      <div className="flex flex-col justify-between gap-4 rounded-lg border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Server className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div>
            <p className="text-[13px] font-semibold text-slate-900">
              Connected to Express API &amp; MongoDB Atlas
            </p>
            <p className="mt-0.5 text-[12.5px] text-slate-500">
              API base URL:{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11.5px] text-slate-800">
                {API_BASE_URL}
              </code>
              . Projects, issues, comments, and profiles persist directly in MongoDB.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => refreshWorkspace()}
          disabled={dataLoading}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
          Sync workspace
        </button>
      </div>
    </div>
  )
}
