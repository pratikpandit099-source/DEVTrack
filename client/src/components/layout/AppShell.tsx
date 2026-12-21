import {
  Bell,
  FolderKanban,
  Gauge,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { evaluateIssuePriority } from '../../utils/priorityEngine'
import { Avatar, BrandMark } from '../ui/Badges'
import { CommandPalette } from '../ui/CommandPalette'
import { CreateIssueModal } from '../ui/CreateIssueModal'
import { CreateProjectModal } from '../ui/CreateProjectModal'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/projects', label: 'Projects', icon: FolderKanban, end: false },
  { to: '/issues', label: 'Issues', icon: ListChecks, end: false },
  { to: '/priority-engine', label: 'Priority Engine', icon: Gauge, end: false },
]

export function AppShell() {
  const {
    currentUser,
    projects,
    issues,
    logout,
    setCreateIssueOpen,
    setCommandOpen,
  } = useApp()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [alertsOpen, setAlertsOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  const escalations = useMemo(() => {
    return issues
      .map((issue) => ({ issue, eval: evaluateIssuePriority(issue) }))
      .filter((item) => item.eval.needsEscalation && !item.eval.isResolved)
      .sort((a, b) => b.eval.score - a.eval.score)
  }, [issues])

  const openIssueCount = useMemo(
    () => issues.filter((i) => i.status !== 'Done').length,
    [issues]
  )

  const pageTitle = useMemo(() => {
    if (location.pathname === '/') return 'Dashboard'
    if (location.pathname === '/projects') return 'Projects'
    if (location.pathname.startsWith('/projects/')) return 'Project Details'
    if (location.pathname === '/issues') return 'Issues'
    if (location.pathname.startsWith('/issues/')) return 'Issue Details'
    if (location.pathname === '/priority-engine') return 'Priority Engine'
    if (location.pathname === '/profile') return 'Profile & Settings'
    return 'DevTrack'
  }, [location.pathname])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand Header */}
      <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-slate-200 px-4">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-[14px] font-semibold tracking-tight text-slate-900"
          onClick={() => setMobileMenuOpen(false)}
        >
          <BrandMark size={22} />
          <span>DevTrack</span>
          <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-[1px] font-mono text-[10px] font-medium text-slate-500">
            v1
          </span>
        </Link>
        <button
          type="button"
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Main Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
        <div className="mb-1 px-2 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </div>
        <nav className="space-y-0.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-md px-2.5 py-[7px] text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0 text-slate-500" />
                {label}
              </span>
              {label === 'Issues' && (
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {openIssueCount}
                </span>
              )}
              {label === 'Priority Engine' && escalations.length > 0 && (
                <span className="rounded bg-amber-100 px-1.5 py-[1px] font-mono text-[10.5px] font-semibold text-amber-800 tabular-nums">
                  {escalations.length}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Projects quick list */}
        <div className="mt-6">
          <div className="mb-1 flex items-center justify-between px-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
              Projects
            </span>
            <Link
              to="/projects"
              className="text-[11px] font-medium text-slate-500 hover:text-slate-800"
              onClick={() => setMobileMenuOpen(false)}
            >
              All
            </Link>
          </div>
          <div className="space-y-0.5">
            {projects.slice(0, 6).map((project) => (
              <NavLink
                key={project.id}
                to={`/projects/${project.id}`}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-md px-2.5 py-[6px] text-[12.5px] transition-colors ${
                    isActive
                      ? 'bg-slate-100 font-medium text-slate-900'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    project.status === 'Active'
                      ? 'bg-blue-600'
                      : project.status === 'Completed'
                        ? 'bg-emerald-500'
                        : 'bg-slate-300'
                  }`}
                />
                <span className="truncate">{project.name}</span>
              </NavLink>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Profile & Settings */}
      <div className="shrink-0 border-t border-slate-200 p-3">
        <NavLink
          to="/profile"
          onClick={() => setMobileMenuOpen(false)}
          className={({ isActive }) =>
            `mb-2 flex items-center gap-2.5 rounded-md px-2.5 py-[6px] text-[12.5px] font-medium transition-colors ${
              isActive
                ? 'bg-slate-100 text-slate-900'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`
          }
        >
          <Settings className="h-3.5 w-3.5 text-slate-500" />
          Profile &amp; Settings
        </NavLink>

        <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/70 px-2.5 py-2">
          <Link
            to="/profile"
            onClick={() => setMobileMenuOpen(false)}
            className="flex min-w-0 items-center gap-2.5"
          >
            <Avatar user={currentUser ?? undefined} size="md" />
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-medium text-slate-900">
                {currentUser?.name}
              </p>
              <p className="truncate text-[11px] text-slate-500">{currentUser?.role}</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded p-1.5 text-slate-400 transition-colors hover:bg-white hover:text-slate-700"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[#f8f9fa]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[240px] shrink-0 border-r border-slate-200 lg:fixed lg:inset-y-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/35"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[256px] border-r border-slate-200 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-[240px]">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 flex h-[52px] shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-[13px]">
              <span className="hidden text-slate-400 sm:inline">Workspace</span>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <span className="truncate font-semibold text-slate-900">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Search / Command trigger */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden h-8 w-56 items-center justify-between rounded-md border border-slate-200 bg-slate-50/70 px-2.5 text-[12.5px] text-slate-500 transition-colors hover:border-slate-300 hover:bg-white md:flex"
            >
              <span className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5 text-slate-400" />
                Search issues...
              </span>
              <kbd className="rounded border border-slate-200 bg-white px-1 py-[1px] font-mono text-[10px] text-slate-400">
                Ctrl K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-50 md:hidden"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Priority Alert Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setAlertsOpen((v) => !v)}
                className="relative flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                aria-label="Priority alerts"
              >
                <Bell className="h-4 w-4" />
                {escalations.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-amber-500 ring-2 ring-white" />
                )}
              </button>

              {alertsOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setAlertsOpen(false)}
                  />
                  <div className="absolute right-0 z-40 mt-1.5 w-80 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
                    <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5">
                      <span className="text-[12.5px] font-semibold text-slate-900">
                        Priority Engine Alerts
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {escalations.length} open
                      </span>
                    </div>
                    <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                      {escalations.length === 0 ? (
                        <p className="px-3.5 py-6 text-center text-[12.5px] text-slate-500">
                          All open issues match their suggested priority.
                        </p>
                      ) : (
                        escalations.slice(0, 5).map(({ issue, eval: ev }) => (
                          <button
                            key={issue.id}
                            type="button"
                            onClick={() => {
                              setAlertsOpen(false)
                              navigate(`/issues/${issue.id}`)
                            }}
                            className="flex w-full flex-col gap-0.5 px-3.5 py-2.5 text-left hover:bg-slate-50"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] font-medium text-slate-500">
                                {issue.key}
                              </span>
                              <span className="rounded bg-amber-50 px-1.5 py-[1px] font-mono text-[10.5px] font-medium text-amber-800 ring-1 ring-amber-200/80 tabular-nums">
                                Score {ev.score} · {ev.suggestedPriority}
                              </span>
                            </div>
                            <p className="truncate text-[12.5px] font-medium text-slate-800">
                              {issue.title}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Currently {issue.priority} · {ev.isOverdue ? `${ev.overdueDays}d overdue` : `${ev.ageDays}d old`}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAlertsOpen(false)
                        navigate('/priority-engine')
                      }}
                      className="w-full border-t border-slate-100 bg-slate-50 px-3.5 py-2 text-center text-[12px] font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Open Priority Engine queue
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Primary CTA */}
            <button
              type="button"
              onClick={() => setCreateIssueOpen(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-slate-900 px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New issue</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-5 sm:px-6 sm:py-6">
          <Outlet />
        </main>
      </div>

      {/* Global Overlays */}
      <CreateIssueModal />
      <CreateProjectModal />
      <CommandPalette />
    </div>
  )
}
