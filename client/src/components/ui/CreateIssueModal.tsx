import { Gauge } from 'lucide-react'
import React, { useMemo, useState } from 'react'
import { useApp } from '../../context/AppContext'
import type { IssuePriority, IssueSeverity, IssueStatus, IssueType } from '../../types'
import { evaluateIssuePriority } from '../../utils/priorityEngine'
import { PriorityBadge } from './Badges'
import { Modal } from './Modal'

export function CreateIssueModal() {
  const {
    createIssueOpen,
    createIssueDefaultProjectId,
    setCreateIssueOpen,
    projects,
    users,
    createIssue,
  } = useApp()

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [selectedProjectId, setSelectedProjectId] = useState<string>('')
  const [assigneeId, setAssigneeId] = useState<string>('')
  const [type, setType] = useState<IssueType>('Bug')
  const [severity, setSeverity] = useState<IssueSeverity>('Medium')
  const [priority, setPriority] = useState<IssuePriority>('Medium')
  const [status, setStatus] = useState<IssueStatus>('Todo')
  const [dueDate, setDueDate] = useState('')
  const [labelsText, setLabelsText] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [previewCreatedAt] = useState(() => new Date().toISOString())

  const projectId =
    selectedProjectId || createIssueDefaultProjectId || projects[0]?.id || ''
  const setProjectId = setSelectedProjectId

  const liveEval = useMemo(
    () =>
      evaluateIssuePriority({
        severity,
        priority,
        status,
        type,
        dueDate: dueDate || null,
        createdAt: previewCreatedAt,
        assigneeId: assigneeId || null,
      }),
    [severity, priority, status, type, dueDate, assigneeId, previewCreatedAt]
  )

  const handleClose = () => {
    setSelectedProjectId('')
    setCreateIssueOpen(false)
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    if (!title.trim()) {
      setError('Issue title is required.')
      return
    }
    if (!projectId) {
      setError('Select a project first.')
      return
    }
    const labels = labelsText
      .split(',')
      .map((l) => l.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 4)

    setSubmitting(true)
    setError('')
    const res = await createIssue({
      title,
      description: description || '',
      projectId,
      assigneeId: assigneeId || null,
      type,
      severity,
      priority,
      status,
      dueDate: dueDate || null,
      labels,
    })
    setSubmitting(false)

    if (res.error) {
      setError(res.error)
      return
    }

    setTitle('')
    setDescription('')
    setSelectedProjectId('')
    setAssigneeId('')
    setDueDate('')
    setLabelsText('')
    setType('Bug')
    setSeverity('Medium')
    setPriority('Medium')
    setStatus('Todo')
    setCreateIssueOpen(false)
  }

  const inputClass =
    'w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 text-[13px] text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15'
  const labelClass = 'mb-1 block text-[12px] font-medium text-slate-700'

  return (
    <Modal
      open={createIssueOpen}
      onClose={handleClose}
      title="Report new issue"
      subtitle="Log a bug, task, or improvement. The rule engine previews urgency live."
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
            {error}
          </div>
        )}

        <div>
          <label className={labelClass} htmlFor="issue-title">
            Title <span className="text-red-500">*</span>
          </label>
          <input
            id="issue-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              if (error) setError('')
            }}
            placeholder="e.g., Login API fails when email contains uppercase characters"
            className={inputClass}
            autoFocus
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="issue-description">
            Description
          </label>
          <textarea
            id="issue-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Steps to reproduce, expected behavior, or implementation notes..."
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass} htmlFor="issue-project">
              Project
            </label>
            <select
              id="issue-project"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className={inputClass}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="issue-type">
              Type
            </label>
            <select
              id="issue-type"
              value={type}
              onChange={(e) => setType(e.target.value as IssueType)}
              className={inputClass}
            >
              <option value="Bug">Bug</option>
              <option value="Task">Task</option>
              <option value="Improvement">Improvement</option>
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="issue-status">
              Status
            </label>
            <select
              id="issue-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as IssueStatus)}
              className={inputClass}
            >
              <option value="Todo">Todo</option>
              <option value="In Progress">In Progress</option>
              <option value="In Review">In Review</option>
              <option value="Done">Done</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelClass} htmlFor="issue-severity">
              Severity
            </label>
            <select
              id="issue-severity"
              value={severity}
              onChange={(e) => setSeverity(e.target.value as IssueSeverity)}
              className={inputClass}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="issue-priority">
              Assigned Priority
            </label>
            <select
              id="issue-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as IssuePriority)}
              className={inputClass}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="issue-assignee">
              Assignee
            </label>
            <select
              id="issue-assignee"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className={inputClass}
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="issue-due">
              Due Date
            </label>
            <input
              id="issue-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="issue-labels">
              Labels (comma-separated)
            </label>
            <input
              id="issue-labels"
              type="text"
              value={labelsText}
              onChange={(e) => setLabelsText(e.target.value)}
              placeholder="backend, auth, regression"
              className={inputClass}
            />
          </div>
        </div>

        {/* Transparent Rule Engine Live Preview */}
        <div className="rounded-md border border-slate-200 bg-slate-50/80 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-slate-600" />
              <span className="text-[12px] font-semibold text-slate-800">
                Smart Priority Engine Preview
              </span>
              <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-700 ring-1 ring-slate-200 tabular-nums">
                Score {liveEval.score}/100
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11.5px] text-slate-500">Suggested:</span>
              <PriorityBadge priority={liveEval.suggestedPriority} />
              {liveEval.isMismatch && !liveEval.isResolved && (
                <button
                  type="button"
                  onClick={() => setPriority(liveEval.suggestedPriority)}
                  className="rounded border border-blue-200 bg-white px-2 py-0.5 text-[11.5px] font-medium text-blue-700 transition-colors hover:bg-blue-50"
                >
                  Apply
                </button>
              )}
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-slate-600">
            {liveEval.reasons.map((r) => (
              <span key={r.rule} className="inline-flex items-center gap-1">
                <span>{r.rule}</span>
                <span className="font-mono font-medium text-slate-800 tabular-nums">
                  +{r.points}
                </span>
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-md border border-slate-200 bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-slate-900 px-3.5 py-1.5 text-[12.5px] font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Creating...' : 'Create issue'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
