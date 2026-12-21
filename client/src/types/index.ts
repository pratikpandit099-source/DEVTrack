export type UserRole = 'Lead' | 'Developer' | 'Reviewer'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  initials: string
  avatarColor: string
  title: string
  createdAt: string
}

export type ProjectStatus = 'Active' | 'On Hold' | 'Completed'

export interface Project {
  id: string
  key: string
  name: string
  description: string
  ownerId: string
  memberIds: string[]
  status: ProjectStatus
  startDate: string
  targetDate: string
  createdAt: string
}

export type IssueType = 'Bug' | 'Task' | 'Improvement'
export type IssueSeverity = 'Low' | 'Medium' | 'High' | 'Critical'
export type IssuePriority = 'Low' | 'Medium' | 'High' | 'Critical'
export type IssueStatus = 'Todo' | 'In Progress' | 'In Review' | 'Done'

export interface Issue {
  id: string
  key: string
  title: string
  description: string
  projectId: string
  creatorId: string
  assigneeId: string | null
  type: IssueType
  severity: IssueSeverity
  priority: IssuePriority
  status: IssueStatus
  labels: string[]
  dueDate: string | null
  createdAt: string
  updatedAt: string
  priorityEvaluation?: PriorityEvaluation
}

export interface IssueComment {
  id: string
  issueId: string
  userId: string
  text: string
  createdAt: string
}

export interface PriorityReason {
  rule: string
  detail: string
  points: number
  kind: 'base' | 'penalty' | 'info'
}

export interface PriorityEvaluation {
  score: number
  suggestedPriority: IssuePriority
  isMismatch: boolean
  needsEscalation: boolean
  isOverdue: boolean
  overdueDays: number
  ageDays: number
  reasons: PriorityReason[]
  isResolved: boolean
}

export interface ActivityEntry {
  id: string
  issueId: string
  userId: string
  action: string
  createdAt: string
}

export type ProjectHealth = 'On Track' | 'At Risk' | 'Needs Attention'

export interface ToastItem {
  id: string
  message: string
  type: 'success' | 'info' | 'error'
}
