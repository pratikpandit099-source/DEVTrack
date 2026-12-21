import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Gauge,
  MessageSquare,
  Send,
  Trash2,
} from 'lucide-react'
import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Avatar,
  IssueTypeIcon,
  PriorityBadge,
  StatusBadge,
} from '../components/ui/Badges'
import { EmptyState } from '../components/ui/EmptyState'
import { useApp } from '../context/AppContext'
import type { IssuePriority, IssueSeverity, IssueStatus, IssueType } from '../types'
import {
  evaluateIssuePriority,
  formatRelativeDate,
  formatShortDate,
} from '../utils/priorityEngine'

export function IssueDetailsPage() {
  const { issueId } = useParams<{ issueId: string }>()
  const navigate = useNavigate()
  const {
    issues,
    users,
    comments,
    activities,
    getProjectById,
    getUserById,
    updateIssue,
    deleteIssue,
    fetchIssueDetails,
    addComment,
  } = useApp()

  useEffect(() => {
    if (issueId) {
      fetchIssueDetails(issueId)
    }
  }, [issueId, fetchIssueDetails])

  const issue = issues.find((i) => i.id === issueId)
  const [commentText, setCommentText] = useState('')
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState('')
  const [editingDesc, setEditingDesc] = useState(false)
  const [descDraft, setDescDraft] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const issueComments = useMemo(
    () =>
      comments
        .filter((c) => c.issueId === issueId)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [comments, issueId]
  )

  const issueActivities = useMemo(
    () =>
      activities
        .filter((a) => a.issueId === issueId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [activities, issueId]
  )

  if (!issue) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="Issue not found"
        description="It may have been deleted or moved."
        actionLabel="Back to issues"
        onAction={() => navigate('/issues')}
      />
    )
  }

  const project = getProjectById(issue.projectId)
  const creator = getUserById(issue.creatorId)
  const ev = evaluateIssuePriority(issue)

  const handleSaveTitle = async () => {
    const clean = titleDraft.trim()
    if (clean && clean !== issue.title) {
      await updateIssue(issue.id, { title: clean }, 'updated issue title')
    }
    setEditingTitle(false)
  }

  const handleSaveDesc = async () => {
    const clean = descDraft.trim()
    if (clean !== issue.description) {
      await updateIssue(issue.id, { description: clean }, 'updated issue description')
    }
    setEditingDesc(false)
  }

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!commentText.trim()) return
    const res = await addComment(issue.id, commentText)
    if (res.ok) setCommentText('')
  }

  const handleDelete = async () => {
    const res = await deleteIssue(issue.id)
    if (res.ok) navigate('/issues')
  }

  const selectClass =
    'w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[12.5px] font-medium text-slate-800 focus:border-blue-600 focus:outline-none'

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[12.5px] text-slate-500">
          <Link
            to="/issues"
            className="inline-flex items-center gap-1 font-medium hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Issues
          </Link>
          <span className="text-slate-300">/</span>
          {project && (
            <>
              <Link to={`/projects/${project.id}`} className="hover:text-slate-900">
                {project.name}
              </Link>
              <span className="text-slate-300">/</span>
            </>
          )}
          <span className="font-mono font-medium text-slate-800">{issue.key}</span>
        </div>

        <div className="flex items-center gap-2">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2.5 py-1">
              <span className="text-[12px] font-medium text-red-700">Delete issue?</span>
              <button
                type="button"
                onClick={handleDelete}
                className="rounded bg-red-600 px-2 py-0.5 text-[11.5px] font-medium text-white hover:bg-red-700"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded px-1.5 py-0.5 text-[11.5px] text-slate-600 hover:bg-white"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Content Column */}
        <div className="space-y-5 lg:col-span-8">
          <div className="rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <IssueTypeIcon type={issue.type} showLabel />
              <span className="text-slate-300">·</span>
              <StatusBadge status={issue.status} />
              {ev.isOverdue && (
                <span className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-[11.5px] font-medium text-red-700">
                  <AlertTriangle className="h-3 w-3" />
                  {ev.overdueDays} {ev.overdueDays === 1 ? 'day' : 'days'} overdue
                </span>
              )}
            </div>

            {editingTitle ? (
              <div className="mt-3 flex items-center gap-2">
                <input
                  type="text"
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveTitle()
                    if (e.key === 'Escape') setEditingTitle(false)
                  }}
                  className="flex-1 rounded-md border border-blue-500 px-3 py-1.5 text-[18px] font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleSaveTitle}
                  className="rounded-md bg-slate-900 p-2 text-white hover:bg-slate-800"
                  aria-label="Save title"
                >
                  <Check className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <h1
                onClick={() => {
                  setTitleDraft(issue.title)
                  setEditingTitle(true)
                }}
                title="Click to edit title"
                className="mt-3 cursor-text rounded px-1 -mx-1 py-0.5 text-[20px] font-semibold leading-snug tracking-tight text-slate-900 transition-colors hover:bg-slate-50"
              >
                {issue.title}
              </h1>
            )}

            <p className="mt-1.5 text-[12px] text-slate-500">
              Reported by <strong className="font-medium text-slate-700">{creator?.name}</strong>{' '}
              · {formatRelativeDate(issue.createdAt)} · Open for {ev.ageDays}d
            </p>

            {/* Description */}
            <div className="mt-5 border-t border-slate-100 pt-4">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">
                  Description
                </h2>
                {!editingDesc && (
                  <button
                    type="button"
                    onClick={() => {
                      setDescDraft(issue.description)
                      setEditingDesc(true)
                    }}
                    className="text-[12px] font-medium text-blue-700 hover:underline"
                  >
                    Edit
                  </button>
                )}
              </div>
              {editingDesc ? (
                <div className="space-y-2">
                  <textarea
                    rows={5}
                    value={descDraft}
                    onChange={(e) => setDescDraft(e.target.value)}
                    className="w-full rounded-md border border-blue-500 p-3 text-[13.5px] leading-relaxed text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    autoFocus
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveDesc}
                      className="rounded-md bg-slate-900 px-3 py-1 text-[12px] font-medium text-white hover:bg-slate-800"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingDesc(false)}
                      className="rounded-md border border-slate-200 px-3 py-1 text-[12px] font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-slate-700">
                  {issue.description}
                </p>
              )}
            </div>

            {issue.labels.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {issue.labels.map((label) => (
                  <span
                    key={label}
                    className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11.5px] text-slate-600"
                  >
                    #{label}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Comments Thread */}
          <div className="rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3">
              <MessageSquare className="h-4 w-4 text-slate-500" />
              <h2 className="text-[13.5px] font-semibold text-slate-900">
                Comments ({issueComments.length})
              </h2>
            </div>

            <div className="divide-y divide-slate-100">
              {issueComments.length === 0 ? (
                <p className="px-5 py-7 text-center text-[12.5px] text-slate-500">
                  No comments yet. Share reproduction steps, root cause findings, or review notes.
                </p>
              ) : (
                issueComments.map((c) => {
                  const author = getUserById(c.userId)
                  return (
                    <div key={c.id} className="flex gap-3 px-5 py-4">
                      <Avatar user={author} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13px] font-semibold text-slate-900">
                            {author?.name}
                          </span>
                          <span className="text-[11.5px] text-slate-400">
                            {author?.role} · {formatRelativeDate(c.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-slate-700">
                          {c.text}
                        </p>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            <form
              onSubmit={handleCommentSubmit}
              className="border-t border-slate-200 bg-slate-50/70 p-4"
            >
              <textarea
                rows={2}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
              <div className="mt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={!commentText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-[12.5px] font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" />
                  Post comment
                </button>
              </div>
            </form>
          </div>

          {/* Activity Log */}
          {issueActivities.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white px-5 py-4">
              <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-wide text-slate-500">
                Activity
              </h2>
              <div className="space-y-2.5">
                {issueActivities.map((act) => {
                  const actor = getUserById(act.userId)
                  return (
                    <div
                      key={act.id}
                      className="flex items-center justify-between gap-3 text-[12.5px]"
                    >
                      <div className="flex items-center gap-2 text-slate-600">
                        <Avatar user={actor} size="xs" />
                        <span>
                          <strong className="font-medium text-slate-800">
                            {actor?.name}
                          </strong>{' '}
                          {act.action}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                        {formatRelativeDate(act.createdAt)}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Sticky Inspector Panel */}
        <aside className="space-y-4 lg:col-span-4">
          {/* Transparent Smart Priority Engine Card */}
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Gauge className="h-4 w-4 text-slate-700" />
                <h2 className="text-[13px] font-semibold text-slate-900">
                  Smart Priority Engine
                </h2>
              </div>
              <span className="font-mono text-[12px] font-semibold text-slate-900 tabular-nums">
                {ev.isResolved ? '—' : `${ev.score}/100`}
              </span>
            </div>

            {!ev.isResolved && (
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    ev.score >= 75
                      ? 'bg-red-600'
                      : ev.score >= 50
                        ? 'bg-orange-500'
                        : ev.score >= 30
                          ? 'bg-amber-500'
                          : 'bg-slate-400'
                  }`}
                  style={{ width: `${ev.score}%` }}
                />
              </div>
            )}

            <div className="mt-3 space-y-1.5">
              {ev.reasons.map((r) => (
                <div
                  key={r.rule}
                  className="flex items-center justify-between rounded bg-slate-50 px-2.5 py-1.5 text-[12px]"
                >
                  <div>
                    <p className="font-medium text-slate-800">{r.rule}</p>
                    <p className="text-[11px] text-slate-500">{r.detail}</p>
                  </div>
                  <span className="font-mono text-[12px] font-semibold text-slate-700 tabular-nums">
                    {r.points > 0 ? `+${r.points}` : '0'}
                  </span>
                </div>
              ))}
            </div>

            {!ev.isResolved && (
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-[12px] text-slate-500">Suggested:</span>
                  <PriorityBadge priority={ev.suggestedPriority} />
                </div>
                {ev.isMismatch && (
                  <button
                    type="button"
                    onClick={() =>
                      updateIssue(
                        issue.id,
                        { priority: ev.suggestedPriority },
                        `applied suggested priority ${ev.suggestedPriority} (score ${ev.score})`
                      )
                    }
                    className="rounded-md bg-slate-900 px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-slate-800"
                  >
                    Apply
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Properties Panel */}
          <div className="space-y-3.5 rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">
              Properties
            </h2>

            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-slate-500">
                Status
              </label>
              <select
                value={issue.status}
                onChange={(e) =>
                  updateIssue(issue.id, { status: e.target.value as IssueStatus })
                }
                className={selectClass}
              >
                <option value="Todo">Todo</option>
                <option value="In Progress">In Progress</option>
                <option value="In Review">In Review</option>
                <option value="Done">Done</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-slate-500">
                Assigned Priority
              </label>
              <select
                value={issue.priority}
                onChange={(e) =>
                  updateIssue(issue.id, { priority: e.target.value as IssuePriority })
                }
                className={selectClass}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-slate-500">
                Severity
              </label>
              <select
                value={issue.severity}
                onChange={(e) =>
                  updateIssue(issue.id, { severity: e.target.value as IssueSeverity })
                }
                className={selectClass}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-slate-500">
                Type
              </label>
              <select
                value={issue.type}
                onChange={(e) =>
                  updateIssue(issue.id, { type: e.target.value as IssueType })
                }
                className={selectClass}
              >
                <option value="Bug">Bug</option>
                <option value="Task">Task</option>
                <option value="Improvement">Improvement</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-slate-500">
                Assignee
              </label>
              <select
                value={issue.assigneeId ?? ''}
                onChange={(e) =>
                  updateIssue(issue.id, { assigneeId: e.target.value || null })
                }
                className={selectClass}
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-medium text-slate-500">
                Due Date
              </label>
              <input
                type="date"
                value={issue.dueDate ?? ''}
                onChange={(e) =>
                  updateIssue(
                    issue.id,
                    { dueDate: e.target.value || null },
                    e.target.value
                      ? `set due date to ${formatShortDate(e.target.value)}`
                      : 'cleared due date'
                  )
                }
                className={selectClass}
              />
            </div>

            <div className="border-t border-slate-100 pt-3 text-[12px] text-slate-500">
              <div className="flex justify-between py-1">
                <span>Project</span>
                {project ? (
                  <Link
                    to={`/projects/${project.id}`}
                    className="font-medium text-blue-700 hover:underline"
                  >
                    {project.name}
                  </Link>
                ) : (
                  <span>—</span>
                )}
              </div>
              <div className="flex justify-between py-1">
                <span>Created</span>
                <span className="font-mono text-[11.5px] text-slate-700">
                  {formatShortDate(issue.createdAt)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span>Last updated</span>
                <span className="font-mono text-[11.5px] text-slate-700">
                  {formatRelativeDate(issue.updatedAt)}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
