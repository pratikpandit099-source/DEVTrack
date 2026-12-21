import {
  ArrowLeft,
  Calendar,
  ListChecks,
  Plus,
  Trash2,
  UserMinus,
  UserPlus,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Avatar,
  IssueTypeIcon,
  PriorityBadge,
  ProjectHealthBadge,
  ProjectStatusBadge,
  SeverityBadge,
} from '../components/ui/Badges'
import { EmptyState } from '../components/ui/EmptyState'
import { useApp } from '../context/AppContext'
import type { IssueStatus, ProjectStatus } from '../types'
import {
  computeProjectHealth,
  evaluateIssuePriority,
  formatShortDate,
} from '../utils/priorityEngine'

export function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const {
    projects,
    issues,
    users,
    getUserById,
    updateProject,
    deleteProject,
    updateIssue,
    setCreateIssueOpen,
  } = useApp()

  const [tab, setTab] = useState<'issues' | 'members'>('issues')
  const [statusFilter, setStatusFilter] = useState<'All' | IssueStatus>('All')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const project = projects.find((p) => p.id === projectId)

  const projectIssues = useMemo(
    () => (project ? issues.filter((i) => i.projectId === project.id) : []),
    [issues, project]
  )

  const visibleIssues = useMemo(
    () =>
      statusFilter === 'All'
        ? projectIssues
        : projectIssues.filter((i) => i.status === statusFilter),
    [projectIssues, statusFilter]
  )

  if (!project) {
    return (
      <EmptyState
        icon={ListChecks}
        title="Project not found"
        description="This project may have been deleted or the URL is invalid."
        actionLabel="Back to projects"
        onAction={() => navigate('/projects')}
      />
    )
  }

  const health = computeProjectHealth(projectIssues)
  const doneCount = projectIssues.filter((i) => i.status === 'Done').length
  const openCount = projectIssues.length - doneCount
  const overdueCount = projectIssues.filter(
    (i) => evaluateIssuePriority(i).isOverdue
  ).length
  const progress =
    projectIssues.length > 0 ? Math.round((doneCount / projectIssues.length) * 100) : 0
  const owner = getUserById(project.ownerId)
  const members = users.filter((u) => project.memberIds.includes(u.id))
  const nonMembers = users.filter((u) => !project.memberIds.includes(u.id))

  const handleToggleMember = (userId: string) => {
    if (userId === project.ownerId) return
    const next = project.memberIds.includes(userId)
      ? project.memberIds.filter((id) => id !== userId)
      : [...project.memberIds, userId]
    updateProject(project.id, { memberIds: next })
  }

  const handleDelete = async () => {
    const res = await deleteProject(project.id)
    if (res.ok) navigate('/projects')
  }

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Projects
      </Link>

      {/* Project Header Card */}
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                {project.key}
              </span>
              <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">
                {project.name}
              </h1>
              <ProjectHealthBadge health={health} />
              <ProjectStatusBadge status={project.status} />
            </div>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-600">
              {project.description}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-[12px] text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Avatar user={owner} size="xs" />
                Lead: <strong className="font-medium text-slate-700">{owner?.name}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Target: <strong className="font-medium text-slate-700">{formatShortDate(project.targetDate)}</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={project.status}
              onChange={(e) =>
                updateProject(project.id, { status: e.target.value as ProjectStatus })
              }
              className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-[12.5px] font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
              aria-label="Project status"
            >
              <option value="Active">Active</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
            </select>
            <button
              type="button"
              onClick={() => setCreateIssueOpen(true, project.id)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-slate-900 px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add issue
            </button>
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex h-8 items-center justify-center rounded-md border border-slate-200 bg-white px-2 text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                title="Delete project"
                aria-label="Delete project"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2 py-1">
                <span className="text-[11.5px] font-medium text-red-700">Delete?</span>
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

        {/* Summary Metrics Row */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
          <div>
            <p className="text-[11.5px] text-slate-500">Progress</p>
            <p className="mt-0.5 font-mono text-[18px] font-semibold text-slate-900 tabular-nums">
              {progress}%
            </p>
          </div>
          <div>
            <p className="text-[11.5px] text-slate-500">Open issues</p>
            <p className="mt-0.5 font-mono text-[18px] font-semibold text-slate-900 tabular-nums">
              {openCount}
            </p>
          </div>
          <div>
            <p className="text-[11.5px] text-slate-500">Completed</p>
            <p className="mt-0.5 font-mono text-[18px] font-semibold text-emerald-700 tabular-nums">
              {doneCount}
            </p>
          </div>
          <div>
            <p className="text-[11.5px] text-slate-500">Overdue</p>
            <p
              className={`mt-0.5 font-mono text-[18px] font-semibold tabular-nums ${
                overdueCount > 0 ? 'text-red-700' : 'text-slate-900'
              }`}
            >
              {overdueCount}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200">
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => setTab('issues')}
            className={`border-b-2 pb-2.5 text-[13px] font-medium transition-colors ${
              tab === 'issues'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Issues ({projectIssues.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('members')}
            className={`border-b-2 pb-2.5 text-[13px] font-medium transition-colors ${
              tab === 'members'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Members ({members.length})
          </button>
        </div>
      </div>

      {tab === 'issues' ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'Todo', 'In Progress', 'In Review', 'Done'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                  statusFilter === st
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {visibleIssues.length === 0 ? (
            <EmptyState
              icon={ListChecks}
              title="No issues in this view"
              description="Report a new bug or task scoped directly to this project."
              actionLabel="Add issue"
              onAction={() => setCreateIssueOpen(true, project.id)}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11.5px] font-medium text-slate-500">
                    <th className="py-2.5 pl-4 pr-3">Issue</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Severity</th>
                    <th className="px-3 py-2.5">Priority</th>
                    <th className="px-3 py-2.5">Assignee</th>
                    <th className="py-2.5 pl-3 pr-4 text-right">Due Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13px]">
                  {visibleIssues.map((issue) => {
                    const ev = evaluateIssuePriority(issue)
                    const assignee = getUserById(issue.assigneeId)
                    return (
                      <tr key={issue.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 pl-4 pr-3">
                          <Link
                            to={`/issues/${issue.id}`}
                            className="group flex items-center gap-2.5"
                          >
                            <IssueTypeIcon type={issue.type} />
                            <span className="font-mono text-[11.5px] font-medium text-slate-500">
                              {issue.key}
                            </span>
                            <span className="max-w-[340px] truncate font-medium text-slate-900 group-hover:text-blue-700">
                              {issue.title}
                            </span>
                          </Link>
                        </td>
                        <td className="px-3 py-2.5">
                          <select
                            value={issue.status}
                            onChange={(e) =>
                              updateIssue(issue.id, { status: e.target.value as IssueStatus })
                            }
                            aria-label={`Change status for ${issue.key}`}
                            className="rounded border border-slate-200 bg-white px-2 py-1 text-[12px] font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
                          >
                            <option value="Todo">Todo</option>
                            <option value="In Progress">In Progress</option>
                            <option value="In Review">In Review</option>
                            <option value="Done">Done</option>
                          </select>
                        </td>
                        <td className="px-3 py-2.5">
                          <SeverityBadge severity={issue.severity} />
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <PriorityBadge priority={issue.priority} />
                            {ev.needsEscalation && (
                              <span
                                className="rounded bg-amber-50 px-1 py-[1px] font-mono text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200"
                                title={`Engine suggests ${ev.suggestedPriority} (score ${ev.score})`}
                              >
                                {ev.score}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <Avatar user={assignee} size="xs" />
                            <span className="text-[12.5px] text-slate-600">
                              {assignee?.name ?? 'Unassigned'}
                            </span>
                          </div>
                        </td>
                        <td
                          className={`whitespace-nowrap py-2.5 pl-3 pr-4 text-right font-mono text-[12px] tabular-nums ${
                            ev.isOverdue ? 'font-medium text-red-700' : 'text-slate-500'
                          }`}
                        >
                          {formatShortDate(issue.dueDate)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-4 py-3">
              <h2 className="text-[13.5px] font-semibold text-slate-900">Active members</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {members.map((member) => {
                const openAssigned = projectIssues.filter(
                  (i) => i.assigneeId === member.id && i.status !== 'Done'
                ).length
                const isLead = member.id === project.ownerId
                return (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar user={member} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-slate-900">
                          {member.name}
                          {isLead && (
                            <span className="ml-2 rounded bg-slate-100 px-1.5 py-[1px] text-[10.5px] font-medium text-slate-600">
                              Owner
                            </span>
                          )}
                        </p>
                        <p className="truncate text-[12px] text-slate-500">
                          {member.email} · {openAssigned} open issues
                        </p>
                      </div>
                    </div>
                    {!isLead && (
                      <button
                        type="button"
                        onClick={() => handleToggleMember(member.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[12px] font-medium text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-4 py-3">
              <h2 className="text-[13.5px] font-semibold text-slate-900">Add to project</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {nonMembers.length === 0 ? (
                <p className="px-4 py-8 text-center text-[12.5px] text-slate-500">
                  All workspace members already have access to this project.
                </p>
              ) : (
                nonMembers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar user={user} size="md" />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-slate-900">
                          {user.name}
                        </p>
                        <p className="truncate text-[12px] text-slate-500">
                          {user.role} · {user.email}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleMember(user.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
