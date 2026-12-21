import {
  ArrowRight,
  FolderKanban,
  Gauge,
  LayoutDashboard,
  ListChecks,
  Plus,
  Search,
  UserCircle2,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { IssueTypeIcon, StatusBadge } from './Badges'

export function CommandPalette() {
  const { commandOpen, setCommandOpen, issues, projects, setCreateIssueOpen, setCreateProjectOpen } =
    useApp()
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    if (!commandOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQuery('')
        setCommandOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [commandOpen, setCommandOpen])

  const q = query.trim().toLowerCase()

  const matchedIssues = useMemo(
    () =>
      issues
        .filter(
          (i) =>
            !q || i.title.toLowerCase().includes(q) || i.key.toLowerCase().includes(q)
        )
        .slice(0, 6),
    [issues, q]
  )

  const matchedProjects = useMemo(
    () =>
      projects
        .filter(
          (p) =>
            !q || p.name.toLowerCase().includes(q) || p.key.toLowerCase().includes(q)
        )
        .slice(0, 4),
    [projects, q]
  )

  if (!commandOpen) return null

  const closePalette = () => {
    setQuery('')
    setCommandOpen(false)
  }

  const go = (path: string) => {
    navigate(path)
    closePalette()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
      <div
        className="absolute inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        onClick={closePalette}
      />
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-3.5 py-2.5">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search issues, projects, or jump to a page..."
            className="w-full bg-transparent text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
            autoFocus
          />
          <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
            ESC
          </kbd>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-2">
          {!q && (
            <div className="mb-2">
              <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Quick actions
              </p>
              <button
                type="button"
                onClick={() => {
                  setCommandOpen(false)
                  setCreateIssueOpen(true)
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] text-slate-800 hover:bg-slate-100"
              >
                <Plus className="h-4 w-4 text-slate-500" />
                <span>Report new issue</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCommandOpen(false)
                  setCreateProjectOpen(true)
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] text-slate-800 hover:bg-slate-100"
              >
                <FolderKanban className="h-4 w-4 text-slate-500" />
                <span>Create new project</span>
              </button>
            </div>
          )}

          {matchedIssues.length > 0 && (
            <div className="mb-2">
              <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Issues
              </p>
              {matchedIssues.map((issue) => (
                <button
                  key={issue.id}
                  type="button"
                  onClick={() => go(`/issues/${issue.id}`)}
                  className="flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left hover:bg-slate-100"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <IssueTypeIcon type={issue.type} />
                    <span className="font-mono text-[11.5px] font-medium text-slate-500">
                      {issue.key}
                    </span>
                    <span className="truncate text-[13px] text-slate-800">{issue.title}</span>
                  </div>
                  <StatusBadge status={issue.status} />
                </button>
              ))}
            </div>
          )}

          {matchedProjects.length > 0 && (
            <div className="mb-2">
              <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Projects
              </p>
              {matchedProjects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => go(`/projects/${project.id}`)}
                  className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left hover:bg-slate-100"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-slate-600">
                      {project.key}
                    </span>
                    <span className="text-[13px] text-slate-800">{project.name}</span>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                </button>
              ))}
            </div>
          )}

          <div>
            <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Navigation
            </p>
            {[
              { label: 'Dashboard', to: '/', icon: LayoutDashboard },
              { label: 'Projects', to: '/projects', icon: FolderKanban },
              { label: 'Issues', to: '/issues', icon: ListChecks },
              { label: 'Priority Engine', to: '/priority-engine', icon: Gauge },
              { label: 'Profile & Settings', to: '/profile', icon: UserCircle2 },
            ].map((item) => (
              <button
                key={item.to}
                type="button"
                onClick={() => go(item.to)}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-slate-700 hover:bg-slate-100"
              >
                <item.icon className="h-3.5 w-3.5 text-slate-400" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
