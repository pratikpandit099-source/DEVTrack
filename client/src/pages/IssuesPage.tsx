import {
  AlertTriangle,
  Kanban,
  List,
  ListChecks,
  Plus,
  Search,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Avatar,
  IssueTypeIcon,
  PriorityBadge,
  SeverityBadge,
} from '../components/ui/Badges'
import { EmptyState } from '../components/ui/EmptyState'
import { useApp } from '../context/AppContext'
import type { Issue, IssuePriority, IssueStatus } from '../types'
import { evaluateIssuePriority, formatShortDate } from '../utils/priorityEngine'

const WORKFLOW_COLUMNS: IssueStatus[] = ['Todo', 'In Progress', 'In Review', 'Done']

export function IssuesPage() {
  const {
    issues,
    projects,
    users,
    getProjectById,
    getUserById,
    updateIssue,
    setCreateIssueOpen,
  } = useApp()

  const [view, setView] = useState<'list' | 'board'>('list')
  const [search, setSearch] = useState('')
  const [projectFilter, setProjectFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState<'All' | IssueStatus>('All')
  const [priorityFilter, setPriorityFilter] = useState<'All' | IssuePriority>('All')
  const [assigneeFilter, setAssigneeFilter] = useState('All')
  const [onlyOverdue, setOnlyOverdue] = useState(false)
  const [onlyFlagged, setOnlyFlagged] = useState(false)
  const [draggedIssueId, setDraggedIssueId] = useState<string | null>(null)
  const [dragOverColumn, setDragOverColumn] = useState<IssueStatus | null>(null)

  const hasFilters =
    search.trim() !== '' ||
    projectFilter !== 'All' ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    assigneeFilter !== 'All' ||
    onlyOverdue ||
    onlyFlagged

  const clearFilters = () => {
    setSearch('')
    setProjectFilter('All')
    setStatusFilter('All')
    setPriorityFilter('All')
    setAssigneeFilter('All')
    setOnlyOverdue(false)
    setOnlyFlagged(false)
  }

  const enriched = useMemo(() => {
    const q = search.trim().toLowerCase()
    return issues
      .map((issue) => ({ issue, ev: evaluateIssuePriority(issue) }))
      .filter(({ issue, ev }) => {
        if (projectFilter !== 'All' && issue.projectId !== projectFilter) return false
        if (statusFilter !== 'All' && issue.status !== statusFilter) return false
        if (priorityFilter !== 'All' && issue.priority !== priorityFilter) return false
        if (assigneeFilter === 'Unassigned' && issue.assigneeId !== null) return false
        if (
          assigneeFilter !== 'All' &&
          assigneeFilter !== 'Unassigned' &&
          issue.assigneeId !== assigneeFilter
        ) {
          return false
        }
        if (onlyOverdue && !ev.isOverdue) return false
        if (onlyFlagged && (!ev.needsEscalation || ev.isResolved)) return false
        if (
          q &&
          !issue.title.toLowerCase().includes(q) &&
          !issue.key.toLowerCase().includes(q) &&
          !issue.labels.some((l) => l.toLowerCase().includes(q))
        ) {
          return false
        }
        return true
      })
      .sort((a, b) => {
        if (a.ev.isResolved !== b.ev.isResolved) return a.ev.isResolved ? 1 : -1
        return b.ev.score - a.ev.score
      })
  }, [
    issues,
    search,
    projectFilter,
    statusFilter,
    priorityFilter,
    assigneeFilter,
    onlyOverdue,
    onlyFlagged,
  ])

  const handleDrop = (column: IssueStatus) => {
    if (draggedIssueId) {
      const target = issues.find((i) => i.id === draggedIssueId)
      if (target && target.status !== column) {
        updateIssue(target.id, { status: column })
      }
    }
    setDraggedIssueId(null)
    setDragOverColumn(null)
  }

  const renderBoardCard = ({
    issue,
    ev,
  }: {
    issue: Issue
    ev: ReturnType<typeof evaluateIssuePriority>
  }) => {
    const project = getProjectById(issue.projectId)
    const assignee = getUserById(issue.assigneeId)

    return (
      <div
        key={issue.id}
        draggable
        onDragStart={() => setDraggedIssueId(issue.id)}
        onDragEnd={() => {
          setDraggedIssueId(null)
          setDragOverColumn(null)
        }}
        className={`group rounded-md border bg-white p-3 transition-all ${
          draggedIssueId === issue.id
            ? 'opacity-50 ring-2 ring-blue-500/40'
            : 'border-slate-200 hover:border-slate-300'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <IssueTypeIcon type={issue.type} />
            <span className="font-mono text-[11px] font-medium text-slate-500">
              {issue.key}
            </span>
          </div>
          {!ev.isResolved && (
            <span
              className={`rounded px-1.5 py-[1px] font-mono text-[10.5px] font-semibold tabular-nums ${
                ev.needsEscalation
                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
              title={`Engine urgency score: ${ev.score}/100 (suggests ${ev.suggestedPriority})`}
            >
              {ev.score}
            </span>
          )}
        </div>

        <Link
          to={`/issues/${issue.id}`}
          className="mt-2 block text-[13px] font-medium leading-snug text-slate-900 group-hover:text-blue-700"
        >
          {issue.title}
        </Link>

        {issue.labels.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {issue.labels.slice(0, 2).map((label) => (
              <span
                key={label}
                className="rounded border border-slate-200 bg-slate-50 px-1.5 py-[1px] text-[10.5px] text-slate-600"
              >
                {label}
              </span>
            ))}
          </div>
        )}

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
          <div className="flex items-center gap-2">
            <PriorityBadge priority={issue.priority} compact />
            {ev.isOverdue && (
              <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-red-700">
                <AlertTriangle className="h-3 w-3" />
                {ev.overdueDays}d
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">{project?.key}</span>
            <Avatar user={assignee} size="xs" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">Issues</h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Track bugs, tasks, and improvements across Todo, In Progress, In Review, and Done.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-md border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setView('list')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[12px] font-medium transition-colors ${
                view === 'list'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setView('board')}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[12px] font-medium transition-colors ${
                view === 'board'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              Board
            </button>
          </div>
          <button
            type="button"
            onClick={() => setCreateIssueOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-slate-900 px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            New issue
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-lg border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by key, title, or label..."
              className="h-8 w-full rounded-md border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-[12.5px] text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            aria-label="Filter by project"
            className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-[12.5px] text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="All">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.key} — {p.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | IssueStatus)}
            aria-label="Filter by status"
            className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-[12.5px] text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="All">All statuses</option>
            {WORKFLOW_COLUMNS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'All' | IssuePriority)}
            aria-label="Filter by priority"
            className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-[12.5px] text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="All">All priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            aria-label="Filter by assignee"
            className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-[12.5px] text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="All">All assignees</option>
            <option value="Unassigned">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyOverdue((v) => !v)}
              className={`rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                onlyOverdue
                  ? 'border-red-300 bg-red-50 text-red-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              Overdue only
            </button>
            <button
              type="button"
              onClick={() => setOnlyFlagged((v) => !v)}
              className={`rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                onlyFlagged
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              Needs priority escalation
            </button>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-3 w-3" />
                Clear filters
              </button>
            )}
          </div>
          <span className="font-mono text-[11.5px] text-slate-500 tabular-nums">
            Showing {enriched.length} of {issues.length}
          </span>
        </div>
      </div>

      {/* Content */}
      {enriched.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No issues match your filters"
          description="Adjust your search criteria or report a new issue to populate this view."
          actionLabel={hasFilters ? 'Clear filters' : 'Report issue'}
          onAction={hasFilters ? clearFilters : () => setCreateIssueOpen(true)}
        />
      ) : view === 'list' ? (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[920px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11.5px] font-medium text-slate-500">
                <th className="py-2.5 pl-4 pr-3">Issue</th>
                <th className="px-3 py-2.5">Project</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Severity</th>
                <th className="px-3 py-2.5">Priority</th>
                <th className="px-3 py-2.5">Score</th>
                <th className="px-3 py-2.5">Assignee</th>
                <th className="py-2.5 pl-3 pr-4 text-right">Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {enriched.map(({ issue, ev }) => {
                const project = getProjectById(issue.projectId)
                const assignee = getUserById(issue.assigneeId)
                return (
                  <tr key={issue.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="py-2.5 pl-4 pr-3">
                      <Link
                        to={`/issues/${issue.id}`}
                        className="group flex items-center gap-2.5"
                      >
                        <IssueTypeIcon type={issue.type} />
                        <span className="shrink-0 font-mono text-[11.5px] font-medium text-slate-500">
                          {issue.key}
                        </span>
                        <span className="max-w-[330px] truncate font-medium text-slate-900 group-hover:text-blue-700">
                          {issue.title}
                        </span>
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <Link
                        to={`/projects/${issue.projectId}`}
                        className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900"
                      >
                        {project?.key ?? '—'}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        value={issue.status}
                        onChange={(e) =>
                          updateIssue(issue.id, { status: e.target.value as IssueStatus })
                        }
                        aria-label={`Status for ${issue.key}`}
                        className="rounded border border-slate-200 bg-white px-2 py-1 text-[12px] font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
                      >
                        {WORKFLOW_COLUMNS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5">
                      <SeverityBadge severity={issue.severity} />
                    </td>
                    <td className="px-3 py-2.5">
                      <PriorityBadge priority={issue.priority} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      {ev.isResolved ? (
                        <span className="font-mono text-[11.5px] text-slate-400">—</span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11.5px] font-semibold tabular-nums ${
                            ev.needsEscalation
                              ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                          title={
                            ev.needsEscalation
                              ? `Suggested: ${ev.suggestedPriority}`
                              : 'Matches suggested threshold'
                          }
                        >
                          {ev.score}
                          {ev.needsEscalation && (
                            <span className="font-sans text-[10px] font-medium">
                              → {ev.suggestedPriority}
                            </span>
                          )}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <Avatar user={assignee} size="xs" />
                        <span className="text-[12.5px] text-slate-600">
                          {assignee?.name.split(' ')[0] ?? 'Unassigned'}
                        </span>
                      </div>
                    </td>
                    <td
                      className={`whitespace-nowrap py-2.5 pl-3 pr-4 text-right font-mono text-[12px] tabular-nums ${
                        ev.isOverdue ? 'font-medium text-red-700' : 'text-slate-500'
                      }`}
                    >
                      {formatShortDate(issue.dueDate)}
                      {ev.isOverdue && (
                        <span className="ml-1 font-sans text-[10.5px] text-red-600">
                          ({ev.overdueDays}d late)
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* 4-Column Kanban Board View */
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {WORKFLOW_COLUMNS.map((col) => {
            const colItems = enriched.filter((x) => x.issue.status === col)
            const isOver = dragOverColumn === col
            return (
              <div
                key={col}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOverColumn(col)
                }}
                onDragLeave={() => setDragOverColumn(null)}
                onDrop={() => handleDrop(col)}
                className={`flex min-h-[340px] flex-col rounded-lg border p-2.5 transition-colors ${
                  isOver
                    ? 'border-blue-400 bg-blue-50/40'
                    : 'border-slate-200 bg-slate-100/60'
                }`}
              >
                <div className="mb-2.5 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        col === 'Todo'
                          ? 'bg-slate-400'
                          : col === 'In Progress'
                            ? 'bg-blue-600'
                            : col === 'In Review'
                              ? 'bg-amber-500'
                              : 'bg-emerald-600'
                      }`}
                    />
                    <h2 className="text-[12.5px] font-semibold text-slate-800">{col}</h2>
                  </div>
                  <span className="rounded bg-white px-1.5 py-[1px] font-mono text-[11px] font-medium text-slate-500 ring-1 ring-slate-200 tabular-nums">
                    {colItems.length}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-2">
                  {colItems.map(renderBoardCard)}
                  {colItems.length === 0 && (
                    <div className="flex flex-1 items-center justify-center rounded-md border border-dashed border-slate-300/80 py-8 text-[12px] text-slate-400">
                      Drop issue here
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
