import React, { useState } from 'react'
import { useApp } from '../../context/AppContext'
import type { ProjectStatus } from '../../types'
import { Avatar } from './Badges'
import { Modal } from './Modal'

export function CreateProjectModal() {
  const { createProjectOpen, setCreateProjectOpen, users, currentUser, createProject } = useApp()

  const [name, setName] = useState('')
  const [key, setKey] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<ProjectStatus>('Active')
  const [targetDate, setTargetDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 30)
    return d.toISOString().slice(0, 10)
  })
  const [memberIds, setMemberIds] = useState<string[]>(currentUser ? [currentUser.id] : [])
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const toggleMember = (id: string) => {
    setMemberIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleNameChange = (val: string) => {
    setName(val)
    if (!key || key.length <= 4) {
      const derived = val
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 4)
      setKey(derived)
    }
    if (error) setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    if (!name.trim()) {
      setError('Project name is required.')
      return
    }
    if (!key.trim()) {
      setError('Enter a short key prefix (e.g., API, DT).')
      return
    }
    setSubmitting(true)
    setError('')
    const res = await createProject({
      name,
      key,
      description: description || '',
      status,
      targetDate,
      memberIds,
    })
    setSubmitting(false)

    if (res.error) {
      setError(res.error)
      return
    }

    setName('')
    setKey('')
    setDescription('')
    setStatus('Active')
    setCreateProjectOpen(false)
  }

  const inputClass =
    'w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[13px] text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15'
  const labelClass = 'mb-1 block text-[12px] font-medium text-slate-700'

  return (
    <Modal
      open={createProjectOpen}
      onClose={() => setCreateProjectOpen(false)}
      title="Create project"
      subtitle="Group issues, milestones, and team members under a shared key prefix."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="sm:col-span-3">
            <label className={labelClass} htmlFor="project-name">
              Project name <span className="text-red-500">*</span>
            </label>
            <input
              id="project-name"
              type="text"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g., Notification Service"
              className={inputClass}
              autoFocus
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="project-key">
              Key
            </label>
            <input
              id="project-key"
              type="text"
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase().slice(0, 6))}
              placeholder="NOTIF"
              className={`${inputClass} font-mono uppercase`}
            />
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="project-desc">
            Description
          </label>
          <textarea
            id="project-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What is the goal and scope of this project?"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="project-status">
              Status
            </label>
            <select
              id="project-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              className={inputClass}
            >
              <option value="Active">Active</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="project-target">
              Target completion date
            </label>
            <input
              id="project-target"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <span className={labelClass}>Team members</span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {users.map((user) => {
              const selected = memberIds.includes(user.id) || currentUser?.id === user.id
              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => toggleMember(user.id)}
                  className={`flex items-center gap-2.5 rounded-md border px-2.5 py-2 text-left transition-colors ${
                    selected
                      ? 'border-blue-300 bg-blue-50/50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <Avatar user={user} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium text-slate-900">{user.name}</p>
                    <p className="truncate text-[11px] text-slate-500">{user.role}</p>
                  </div>
                  <span
                    className={`h-4 w-4 rounded border text-center text-[10px] font-bold leading-[14px] ${
                      selected
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-300 bg-white text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => setCreateProjectOpen(false)}
            className="rounded-md border border-slate-200 bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-slate-900 px-3.5 py-1.5 text-[12.5px] font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Creating...' : 'Create project'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
