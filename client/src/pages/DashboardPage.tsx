import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  Gauge,
  ListChecks,
  Plus,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Avatar,
  IssueTypeIcon,
  PriorityBadge,
  StatusBadge,
} from '../components/ui/Badges'
import { useApp } from '../context/AppContext'
import { VELOCITY_SERIES } from '../data/seedData'
import type { IssueStatus } from '../types'
import { evaluateIssuePriority, formatRelativeDate } from '../utils/priorityEngine'

const STATUS_CHART_COLORS: Record<IssueStatus, string> = {
  Todo: '#94a3b8',
  'In Progress': '#2563eb',
  'In Review': '#d97706',
  Done: '#059669',
}

export function DashboardPage() {
  const {
    currentUser,
    projects,
    issues,
    users,
    getProjectById,
    getUserById,
    updateIssue,
    setCreateIssueOpen,
    setCreateProjectOpen,
  } = useApp()

  const stats = useMemo(() => {
    const activeProjects = projects.filter((p) => p.status === 'Active').length
    const totalIssues = issues.length
    const doneIssues = issues.filter((i) => i.status === 'Done').length
    const openIssues = totalIssues - doneIssues
    const evaluations = issues.map((issue) => ({ issue, ev: evaluateIssuePriority(issue) }))
    const overdue = evaluations.filter((x) => x.ev.isOverdue).length
    const escalations = evaluations
      .filter((x) => x.ev.needsEscalation && !x.ev.isResolved)
      .sort((a, b) => b.ev.score - a.ev.score)
    const completionRate = totalIssues > 0 ? Math.round((doneIssues / totalIssues) * 100) : 0

    return {
      activeProjects,
      totalProjects: projects.length,
      openIssues,
      doneIssues,
      totalIssues,
      overdue,
      escalations,
      completionRate,
    }
  }, [projects, issues])

  const statusData = useMemo(() => {
    const statuses: IssueStatus[] = ['Todo', 'In Progress', 'In Review', 'Done']
    return statuses.map((name) => ({
      name,
      value: issues.filter((i) => i.status === name).length,
      color: STATUS_CHART_COLORS[name],
    }))
  }, [issues])

  const workload = useMemo(() => {
    return users
      .map((user) => {
        const assigned = issues.filter((i) => i.assigneeId === user.id && i.status !== 'Done')
        const overdueCount = assigned.filter((i) => evaluateIssuePriority(i).isOverdue).length
        return { user, openCount: assigned.length, overdueCount }
      })
      .sort((a, b) => b.openCount - a.openCount)
  }, [users, issues])

  const maxWorkload = Math.max(1, ...workload.map((w) => w.openCount))

  const recentIssues = useMemo(
    () =>
      [...issues]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 6),
    [issues]
  )

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">
            Engineering Overview
          </h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Signed in as {currentUser?.name} · {stats.openIssues} open issues across {stats.activeProjects} active projects.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCreateProjectOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-[12.5px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5 text-slate-500" />
            New project
          </button>
          <button
            type="button"
            onClick={() => setCreateIssueOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-slate-900 px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Report issue
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-slate-500">Total Projects</span>
            <FolderKanban className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[26px] font-semibold leading-none tracking-tight text-slate-900 tabular-nums">
              {stats.totalProjects}
            </span>
            <span className="text-[12px] text-slate-500">{stats.activeProjects} active</span>
          </div>
          <p className="mt-2.5 text-[11.5px] text-slate-400">
            {stats.totalProjects - stats.activeProjects} paused or completed
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-slate-500">Open Issues</span>
            <ListChecks className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[26px] font-semibold leading-none tracking-tight text-slate-900 tabular-nums">
              {stats.openIssues}
            </span>
            <span className="text-[12px] text-slate-500">of {stats.totalIssues} total</span>
          </div>
          <p className="mt-2.5 text-[11.5px] text-slate-400">
            {issues.filter((i) => i.status === 'In Review').length} awaiting review
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-slate-500">Overdue Issues</span>
            <AlertTriangle
              className={`h-4 w-4 ${stats.overdue > 0 ? 'text-red-500' : 'text-slate-400'}`}
            />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-[26px] font-semibold leading-none tracking-tight tabular-nums ${
                stats.overdue > 0 ? 'text-red-700' : 'text-slate-900'
              }`}
            >
              {stats.overdue}
            </span>
            <span className="text-[12px] text-slate-500">past due date</span>
          </div>
          <p className="mt-2.5 text-[11.5px] text-slate-400">
            {stats.escalations.length} flagged for priority review
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-slate-500">Completion Rate</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[26px] font-semibold leading-none tracking-tight text-slate-900 tabular-nums">
              {stats.completionRate}%
            </span>
            <span className="text-[12px] text-slate-500">{stats.doneIssues} resolved</span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all"
              style={{ width: `${stats.completionRate}%` }}
            />
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Velocity Bar Chart */}
        <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-semibold text-slate-900">Issue Throughput</h2>
              <p className="text-[12px] text-slate-500">
                Issues created vs. resolved across the last 6 weeks
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11.5px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-slate-300" />
                Created
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[2px] bg-blue-600" />
                Completed
              </span>
            </div>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={VELOCITY_SERIES} barGap={4} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 3" vertical={false} stroke="#e5e7eb" />
                <XAxis
                  dataKey="week"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11.5, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.06)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="created" name="Created" fill="#cbd5e1" radius={[3, 3, 0, 0]} maxBarSize={22} />
                <Bar dataKey="completed" name="Completed" fill="#2563eb" radius={[3, 3, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Workflow Distribution */}
        <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="mb-3">
            <h2 className="text-[14px] font-semibold text-slate-900">Workflow Breakdown</h2>
            <p className="text-[12px] text-slate-500">Current distribution across all statuses</p>
          </div>
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="relative h-[180px] w-[180px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={80}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: '6px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[22px] font-semibold leading-none text-slate-900 tabular-nums">
                  {stats.totalIssues}
                </span>
                <span className="mt-1 text-[11px] text-slate-500">Total</span>
              </div>
            </div>

            <div className="w-full flex-1 space-y-2.5">
              {statusData.map((item) => {
                const pct =
                  stats.totalIssues > 0 ? Math.round((item.value / stats.totalIssues) * 100) : 0
                return (
                  <div key={item.name} className="space-y-1">
                    <div className="flex items-center justify-between text-[12.5px]">
                      <span className="flex items-center gap-2 text-slate-700">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.name}
                      </span>
                      <span className="font-mono text-[12px] text-slate-900 tabular-nums">
                        {item.value}{' '}
                        <span className="text-slate-400">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Priority Engine Queue & Team Workload */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-slate-600" />
              <h2 className="text-[14px] font-semibold text-slate-900">
                Suggested Priority Escalations
              </h2>
              <span className="rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[11px] font-medium text-amber-800 ring-1 ring-amber-200/80 tabular-nums">
                {stats.escalations.length}
              </span>
            </div>
            <Link
              to="/priority-engine"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-600 hover:text-slate-900"
            >
              View rules &amp; queue
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {stats.escalations.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600" />
                <p className="mt-2 text-[13px] font-medium text-slate-900">
                  Priorities are aligned
                </p>
                <p className="mt-0.5 text-[12.5px] text-slate-500">
                  No open issues currently exceed their assigned priority score threshold.
                </p>
              </div>
            ) : (
              stats.escalations.slice(0, 4).map(({ issue, ev }) => (
                <div
                  key={issue.id}
                  className="flex flex-col justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11.5px] font-medium text-slate-500">
                        {issue.key}
                      </span>
                      <Link
                        to={`/issues/${issue.id}`}
                        className="truncate text-[13px] font-medium text-slate-900 hover:text-blue-700"
                      >
                        {issue.title}
                      </Link>
                    </div>
                    <p className="mt-1 text-[11.5px] text-slate-500">
                      Assigned <span className="font-medium text-slate-700">{issue.priority}</span> →
                      Engine score{' '}
                      <span className="font-mono font-semibold text-slate-800 tabular-nums">
                        {ev.score}/100
                      </span>{' '}
                      ({ev.reasons.map((r) => `${r.rule} +${r.points}`).join(' · ')})
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <PriorityBadge priority={ev.suggestedPriority} />
                    <button
                      type="button"
                      onClick={() =>
                        updateIssue(
                          issue.id,
                          { priority: ev.suggestedPriority },
                          `applied suggested priority ${ev.suggestedPriority} (score ${ev.score})`
                        )
                      }
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Developer Workload */}
        <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-[14px] font-semibold text-slate-900">Developer Workload</h2>
            <p className="text-[12px] text-slate-500">Open assigned issues per team member</p>
          </div>
          <div className="space-y-4">
            {workload.map(({ user, openCount, overdueCount }) => {
              const pct = Math.round((openCount / maxWorkload) * 100)
              return (
                <div key={user.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar user={user} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-medium text-slate-900">
                          {user.name}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">{user.title}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {overdueCount > 0 && (
                        <span className="rounded bg-red-50 px-1.5 py-[1px] text-[10.5px] font-medium text-red-700 ring-1 ring-red-200/80 tabular-nums">
                          {overdueCount} overdue
                        </span>
                      )}
                      <span className="font-mono text-[12px] font-semibold text-slate-800 tabular-nums">
                        {openCount} open
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${overdueCount > 0 ? 'bg-slate-700' : 'bg-blue-600'}`}
                      style={{ width: `${openCount > 0 ? Math.max(10, pct) : 0}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      {/* Recent Issues Table */}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="text-[14px] font-semibold text-slate-900">Recent Issues</h2>
            <p className="text-[12px] text-slate-500">Latest updated bugs, tasks, and improvements</p>
          </div>
          <Link
            to="/issues"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-600 hover:text-slate-900"
          >
            All issues
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11.5px] font-medium text-slate-500">
                <th className="py-2.5 pl-5 pr-3">Issue</th>
                <th className="px-3 py-2.5">Project</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Priority</th>
                <th className="px-3 py-2.5">Assignee</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {recentIssues.map((issue) => {
                const project = getProjectById(issue.projectId)
                const assignee = getUserById(issue.assigneeId)
                return (
                  <tr key={issue.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="py-2.5 pl-5 pr-3">
                      <Link
                        to={`/issues/${issue.id}`}
                        className="group flex items-center gap-2.5"
                      >
                        <IssueTypeIcon type={issue.type} />
                        <span className="shrink-0 font-mono text-[11.5px] font-medium text-slate-500">
                          {issue.key}
                        </span>
                        <span className="max-w-[340px] truncate font-medium text-slate-900 group-hover:text-blue-700">
                          {issue.title}
                        </span>
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-[12.5px] text-slate-600">
                      {project?.name ?? '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={issue.status} />
                    </td>
                    <td className="px-3 py-2.5">
                      <PriorityBadge priority={issue.priority} compact />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <Avatar user={assignee} size="xs" />
                        <span className="text-[12.5px] text-slate-600">
                          {assignee?.name.split(' ')[0] ?? 'Unassigned'}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-3 pr-5 text-right font-mono text-[11.5px] text-slate-400 tabular-nums">
                      {formatRelativeDate(issue.updatedAt)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
