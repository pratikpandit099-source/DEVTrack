import { FolderKanban, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AvatarStack,
  ProjectHealthBadge,
  ProjectStatusBadge,
} from '../components/ui/Badges'
import { EmptyState } from '../components/ui/EmptyState'
import { useApp } from '../context/AppContext'
import type { ProjectStatus, User } from '../types'
import {
  computeProjectHealth,
  evaluateIssuePriority,
  formatShortDate,
} from '../utils/priorityEngine'

export function ProjectsPage() {
  const { projects, issues, users, setCreateProjectOpen } = useApp()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus>('All')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return projects.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.key.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [projects, search, statusFilter])

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">Projects</h1>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Manage team repositories, member access, and overall delivery health.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateProjectOpen(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-slate-900 px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
          New project
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter projects..."
            className="h-8 w-full rounded-md border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-[12.5px] text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 p-0.5">
          {(['All', 'Active', 'On Hold', 'Completed'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded px-2.5 py-1 text-[12px] font-medium transition-colors ${
                statusFilter === status
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Project Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No matching projects"
          description="Try clearing your filters or create a new project to start tracking issues."
          actionLabel="Create project"
          onAction={() => setCreateProjectOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((project) => {
            const pIssues = issues.filter((i) => i.projectId === project.id)
            const doneCount = pIssues.filter((i) => i.status === 'Done').length
            const openCount = pIssues.length - doneCount
            const overdueCount = pIssues.filter(
              (i) => evaluateIssuePriority(i).isOverdue
            ).length
            const progress =
              pIssues.length > 0 ? Math.round((doneCount / pIssues.length) * 100) : 0
            const health = computeProjectHealth(pIssues)
            const members = project.memberIds
              .map((id) => users.find((u) => u.id === id))
              .filter((u): u is User => Boolean(u))

            return (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="group flex flex-col rounded-lg border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-slate-600">
                        {project.key}
                      </span>
                      <h2 className="truncate text-[15px] font-semibold text-slate-900 group-hover:text-blue-700">
                        {project.name}
                      </h2>
                    </div>
                  </div>
                  <ProjectHealthBadge health={health} />
                </div>

                <p className="mt-2.5 line-clamp-2 text-[13px] leading-relaxed text-slate-600">
                  {project.description}
                </p>

                {/* Progress Bar */}
                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-slate-500">
                      Completion ({doneCount}/{pIssues.length} issues)
                    </span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">
                      {progress}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        progress === 100 ? 'bg-emerald-600' : 'bg-blue-600'
                      }`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>

                {/* Metrics Strip */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                  <div className="flex items-center gap-3">
                    <AvatarStack users={members} max={4} />
                    <ProjectStatusBadge status={project.status} />
                  </div>
                  <div className="flex items-center gap-3 text-[12px] text-slate-500 tabular-nums">
                    <span>
                      <strong className="font-semibold text-slate-800">{openCount}</strong> open
                    </span>
                    {overdueCount > 0 && (
                      <span className="font-medium text-red-700">{overdueCount} overdue</span>
                    )}
                    <span className="hidden text-slate-400 sm:inline">
                      Due {formatShortDate(project.targetDate)}
                    </span>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
