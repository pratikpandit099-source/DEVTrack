import axios from 'axios'
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, getApiErrorMessage, TOKEN_STORAGE_KEY } from '../services/api'
import type {
  ActivityEntry,
  Issue,
  IssueComment,
  IssuePriority,
  IssueSeverity,
  IssueStatus,
  IssueType,
  Project,
  ProjectStatus,
  ToastItem,
  User,
  UserRole,
} from '../types'

export interface CreateProjectInput {
  name: string
  key: string
  description: string
  status: ProjectStatus
  targetDate: string
  memberIds: string[]
}

export interface CreateIssueInput {
  title: string
  description: string
  projectId: string
  assigneeId: string | null
  type: IssueType
  severity: IssueSeverity
  priority: IssuePriority
  status: IssueStatus
  dueDate: string | null
  labels?: string[]
}

interface ActionResult {
  ok: boolean
  error?: string
}

interface AppContextValue {
  users: User[]
  projects: Project[]
  issues: Issue[]
  comments: IssueComment[]
  activities: ActivityEntry[]
  currentUser: User | null
  authLoading: boolean
  dataLoading: boolean
  toasts: ToastItem[]
  createIssueOpen: boolean
  createIssueDefaultProjectId: string | null
  createProjectOpen: boolean
  commandOpen: boolean
  setCreateIssueOpen: (open: boolean, projectId?: string | null) => void
  setCreateProjectOpen: (open: boolean) => void
  setCommandOpen: (open: boolean) => void
  dismissToast: (id: string) => void
  pushToast: (message: string, type?: ToastItem['type']) => void
  // Auth
  login: (email: string, password: string) => Promise<ActionResult>
  register: (name: string, email: string, password: string, role: UserRole) => Promise<ActionResult>
  logout: () => void
  updateProfile: (patch: Partial<Pick<User, 'name' | 'title' | 'role'>>) => Promise<ActionResult>
  refreshWorkspace: () => Promise<void>
  // Projects
  createProject: (input: CreateProjectInput) => Promise<{ project?: Project; error?: string }>
  updateProject: (id: string, patch: Partial<Project>) => Promise<ActionResult>
  deleteProject: (id: string) => Promise<ActionResult>
  // Issues
  createIssue: (input: CreateIssueInput) => Promise<{ issue?: Issue; error?: string }>
  updateIssue: (id: string, patch: Partial<Issue>, activityNote?: string) => Promise<ActionResult>
  deleteIssue: (id: string) => Promise<ActionResult>
  fetchIssueDetails: (issueId: string) => Promise<void>
  addComment: (issueId: string, text: string) => Promise<ActionResult>
  // Helpers
  getUserById: (id: string | null) => User | undefined
  getProjectById: (id: string) => Project | undefined
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [issues, setIssues] = useState<Issue[]>([])
  const [comments, setComments] = useState<IssueComment[]>([])
  const [activities, setActivities] = useState<ActivityEntry[]>([])
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [dataLoading, setDataLoading] = useState(false)
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [createIssueOpen, setIssueModalOpen] = useState(false)
  const [createIssueDefaultProjectId, setCreateIssueDefaultProjectId] = useState<string | null>(null)
  const [createProjectOpen, setCreateProjectOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)

  const pushToast = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev.slice(-2), { id, message, type }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 3400)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const setCreateIssueOpen = useCallback((open: boolean, projectId?: string | null) => {
    setCreateIssueDefaultProjectId(projectId ?? null)
    setIssueModalOpen(open)
  }, [])

  const clearSessionState = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    setCurrentUser(null)
    setUsers([])
    setProjects([])
    setIssues([])
    setComments([])
    setActivities([])
  }, [])

  const refreshWorkspace = useCallback(async () => {
    setDataLoading(true)
    try {
      const [usersRes, projectsRes, issuesRes] = await Promise.all([
        api.get<{ users: User[] }>('/auth/users'),
        api.get<{ projects: Project[] }>('/projects'),
        api.get<{ issues: Issue[] }>('/issues'),
      ])
      setUsers(usersRes.data.users)
      setProjects(projectsRes.data.projects)
      setIssues(issuesRes.data.issues)
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) {
        clearSessionState()
      } else {
        pushToast(getApiErrorMessage(err, 'Failed to load workspace data.'), 'error')
      }
    } finally {
      setDataLoading(false)
    }
  }, [clearSessionState, pushToast])

  // Hydrate authenticated session from JWT on initial mount
  useEffect(() => {
    let active = true
    async function hydrate() {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY)
      if (!token) {
        if (active) setAuthLoading(false)
        return
      }
      try {
        const meRes = await api.get<{ user: User }>('/auth/me')
        if (!active) return
        setCurrentUser(meRes.data.user)
        const [usersRes, projectsRes, issuesRes] = await Promise.all([
          api.get<{ users: User[] }>('/auth/users'),
          api.get<{ projects: Project[] }>('/projects'),
          api.get<{ issues: Issue[] }>('/issues'),
        ])
        if (!active) return
        setUsers(usersRes.data.users)
        setProjects(projectsRes.data.projects)
        setIssues(issuesRes.data.issues)
      } catch {
        if (!active) return
        clearSessionState()
      } finally {
        if (active) setAuthLoading(false)
      }
    }
    hydrate()
    return () => {
      active = false
    }
  }, [clearSessionState])

  // Global Cmd/Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const getUserById = useCallback(
    (id: string | null) => (id ? users.find((u) => u.id === id) : undefined),
    [users]
  )

  const getProjectById = useCallback(
    (id: string) => projects.find((p) => p.id === id),
    [projects]
  )

  const login = useCallback(
    async (email: string, password: string): Promise<ActionResult> => {
      const cleanEmail = email.trim().toLowerCase()
      if (!cleanEmail || !password) {
        return { ok: false, error: 'Enter both your email address and password.' }
      }
      try {
        const res = await api.post<{ token: string; user: User }>('/auth/login', {
          email: cleanEmail,
          password,
        })
        localStorage.setItem(TOKEN_STORAGE_KEY, res.data.token)
        setCurrentUser(res.data.user)
        await refreshWorkspace()
        pushToast(`Signed in as ${res.data.user.name}`, 'info')
        return { ok: true }
      } catch (err) {
        return { ok: false, error: getApiErrorMessage(err, 'Invalid email or password.') }
      }
    },
    [refreshWorkspace, pushToast]
  )

  const register = useCallback(
    async (
      name: string,
      email: string,
      password: string,
      role: UserRole
    ): Promise<ActionResult> => {
      const cleanName = name.trim()
      const cleanEmail = email.trim().toLowerCase()
      if (!cleanName || cleanName.length < 2) {
        return { ok: false, error: 'Please enter your full name (at least 2 characters).' }
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { ok: false, error: 'Enter a valid email address.' }
      }
      if (password.length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters.' }
      }
      try {
        const res = await api.post<{ token: string; user: User }>('/auth/register', {
          name: cleanName,
          email: cleanEmail,
          password,
          role,
        })
        localStorage.setItem(TOKEN_STORAGE_KEY, res.data.token)
        setCurrentUser(res.data.user)
        await refreshWorkspace()
        pushToast(`Account created — welcome, ${res.data.user.name}`)
        return { ok: true }
      } catch (err) {
        return { ok: false, error: getApiErrorMessage(err, 'Could not create account.') }
      }
    },
    [refreshWorkspace, pushToast]
  )

  const logout = useCallback(() => {
    clearSessionState()
    pushToast('Signed out of workspace', 'info')
  }, [clearSessionState, pushToast])

  const updateProfile = useCallback(
    async (patch: Partial<Pick<User, 'name' | 'title' | 'role'>>): Promise<ActionResult> => {
      try {
        const res = await api.put<{ user: User }>('/auth/me', patch)
        setCurrentUser(res.data.user)
        setUsers((prev) => prev.map((u) => (u.id === res.data.user.id ? res.data.user : u)))
        pushToast('Profile updated')
        return { ok: true }
      } catch (err) {
        const msg = getApiErrorMessage(err, 'Failed to update profile.')
        pushToast(msg, 'error')
        return { ok: false, error: msg }
      }
    },
    [pushToast]
  )

  const createProject = useCallback(
    async (input: CreateProjectInput) => {
      try {
        const res = await api.post<{ project: Project }>('/projects', input)
        setProjects((prev) => [res.data.project, ...prev])
        pushToast(`Created project ${res.data.project.name}`)
        return { project: res.data.project }
      } catch (err) {
        const msg = getApiErrorMessage(err, 'Failed to create project.')
        pushToast(msg, 'error')
        return { error: msg }
      }
    },
    [pushToast]
  )

  const updateProject = useCallback(
    async (id: string, patch: Partial<Project>): Promise<ActionResult> => {
      try {
        const payload: Record<string, unknown> = {}
        if (patch.name !== undefined) payload.name = patch.name
        if (patch.key !== undefined) payload.key = patch.key
        if (patch.description !== undefined) payload.description = patch.description
        if (patch.status !== undefined) payload.status = patch.status
        if (patch.targetDate !== undefined) payload.targetDate = patch.targetDate
        if (patch.memberIds !== undefined) payload.memberIds = patch.memberIds

        const res = await api.put<{ project: Project }>(`/projects/${id}`, payload)
        setProjects((prev) => prev.map((p) => (p.id === id ? res.data.project : p)))
        pushToast('Project saved')
        return { ok: true }
      } catch (err) {
        const msg = getApiErrorMessage(err, 'Failed to update project.')
        pushToast(msg, 'error')
        return { ok: false, error: msg }
      }
    },
    [pushToast]
  )

  const deleteProject = useCallback(
    async (id: string): Promise<ActionResult> => {
      try {
        await api.delete(`/projects/${id}`)
        setProjects((prev) => prev.filter((p) => p.id !== id))
        setIssues((prev) => {
          const removedIds = new Set(prev.filter((i) => i.projectId === id).map((i) => i.id))
          setComments((cPrev) => cPrev.filter((c) => !removedIds.has(c.issueId)))
          setActivities((aPrev) => aPrev.filter((a) => !removedIds.has(a.issueId)))
          return prev.filter((i) => i.projectId !== id)
        })
        pushToast('Project deleted', 'info')
        return { ok: true }
      } catch (err) {
        const msg = getApiErrorMessage(err, 'Failed to delete project.')
        pushToast(msg, 'error')
        return { ok: false, error: msg }
      }
    },
    [pushToast]
  )

  const createIssue = useCallback(
    async (input: CreateIssueInput) => {
      try {
        const res = await api.post<{ issue: Issue }>('/issues', {
          ...input,
          dueDate: input.dueDate || null,
          assigneeId: input.assigneeId || null,
          labels: input.labels ?? [],
        })
        setIssues((prev) => [res.data.issue, ...prev])
        pushToast(`Created ${res.data.issue.key}`)
        return { issue: res.data.issue }
      } catch (err) {
        const msg = getApiErrorMessage(err, 'Failed to create issue.')
        pushToast(msg, 'error')
        return { error: msg }
      }
    },
    [pushToast]
  )

  const updateIssue = useCallback(
    async (id: string, patch: Partial<Issue>, activityNote?: string): Promise<ActionResult> => {
      try {
        const payload: Record<string, unknown> = {}
        if (patch.title !== undefined) payload.title = patch.title
        if (patch.description !== undefined) payload.description = patch.description
        if (patch.type !== undefined) payload.type = patch.type
        if (patch.severity !== undefined) payload.severity = patch.severity
        if (patch.priority !== undefined) payload.priority = patch.priority
        if (patch.status !== undefined) payload.status = patch.status
        if (patch.labels !== undefined) payload.labels = patch.labels
        if ('assigneeId' in patch) payload.assigneeId = patch.assigneeId ?? null
        if ('dueDate' in patch) payload.dueDate = patch.dueDate || null

        const res = await api.put<{ issue: Issue; activities: ActivityEntry[] }>(
          `/issues/${id}`,
          payload
        )
        setIssues((prev) => prev.map((i) => (i.id === id ? res.data.issue : i)))
        if (Array.isArray(res.data.activities)) {
          setActivities((prev) => [
            ...res.data.activities,
            ...prev.filter((a) => a.issueId !== id),
          ])
        }
        pushToast(activityNote ? `Updated: ${activityNote}` : 'Issue updated')
        return { ok: true }
      } catch (err) {
        const msg = getApiErrorMessage(err, 'Failed to update issue.')
        pushToast(msg, 'error')
        return { ok: false, error: msg }
      }
    },
    [pushToast]
  )

  const deleteIssue = useCallback(
    async (id: string): Promise<ActionResult> => {
      try {
        await api.delete(`/issues/${id}`)
        setIssues((prev) => prev.filter((i) => i.id !== id))
        setComments((prev) => prev.filter((c) => c.issueId !== id))
        setActivities((prev) => prev.filter((a) => a.issueId !== id))
        pushToast('Issue deleted', 'info')
        return { ok: true }
      } catch (err) {
        const msg = getApiErrorMessage(err, 'Failed to delete issue.')
        pushToast(msg, 'error')
        return { ok: false, error: msg }
      }
    },
    [pushToast]
  )

  const fetchIssueDetails = useCallback(async (issueId: string) => {
    try {
      const [issueRes, commentsRes] = await Promise.all([
        api.get<{ issue: Issue; activities: ActivityEntry[] }>(`/issues/${issueId}`),
        api.get<{ comments: IssueComment[] }>(`/issues/${issueId}/comments`),
      ])
      setIssues((prev) =>
        prev.some((i) => i.id === issueId)
          ? prev.map((i) => (i.id === issueId ? issueRes.data.issue : i))
          : [issueRes.data.issue, ...prev]
      )
      setActivities((prev) => [
        ...issueRes.data.activities,
        ...prev.filter((a) => a.issueId !== issueId),
      ])
      setComments((prev) => [
        ...commentsRes.data.comments,
        ...prev.filter((c) => c.issueId !== issueId),
      ])
    } catch {
      // Page component displays not-found / empty state cleanly
    }
  }, [])

  const addComment = useCallback(
    async (issueId: string, text: string): Promise<ActionResult> => {
      const clean = text.trim()
      if (!clean) return { ok: false, error: 'Comment cannot be empty.' }
      try {
        const res = await api.post<{ comment: IssueComment }>(`/issues/${issueId}/comments`, {
          text: clean,
        })
        setComments((prev) => [...prev, res.data.comment])
        setIssues((prev) =>
          prev.map((i) =>
            i.id === issueId ? { ...i, updatedAt: res.data.comment.createdAt } : i
          )
        )
        pushToast('Comment posted')
        return { ok: true }
      } catch (err) {
        const msg = getApiErrorMessage(err, 'Failed to post comment.')
        pushToast(msg, 'error')
        return { ok: false, error: msg }
      }
    },
    [pushToast]
  )

  const value = useMemo<AppContextValue>(
    () => ({
      users,
      projects,
      issues,
      comments,
      activities,
      currentUser,
      authLoading,
      dataLoading,
      toasts,
      createIssueOpen,
      createIssueDefaultProjectId,
      createProjectOpen,
      commandOpen,
      setCreateIssueOpen,
      setCreateProjectOpen,
      setCommandOpen,
      dismissToast,
      pushToast,
      login,
      register,
      logout,
      updateProfile,
      refreshWorkspace,
      createProject,
      updateProject,
      deleteProject,
      createIssue,
      updateIssue,
      deleteIssue,
      fetchIssueDetails,
      addComment,
      getUserById,
      getProjectById,
    }),
    [
      users,
      projects,
      issues,
      comments,
      activities,
      currentUser,
      authLoading,
      dataLoading,
      toasts,
      createIssueOpen,
      createIssueDefaultProjectId,
      createProjectOpen,
      commandOpen,
      setCreateIssueOpen,
      dismissToast,
      pushToast,
      login,
      register,
      logout,
      updateProfile,
      refreshWorkspace,
      createProject,
      updateProject,
      deleteProject,
      createIssue,
      updateIssue,
      deleteIssue,
      fetchIssueDetails,
      addComment,
      getUserById,
      getProjectById,
    ]
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
