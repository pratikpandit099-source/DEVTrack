import type {
  Issue,
  IssuePriority,
  IssueSeverity,
  PriorityEvaluation,
  PriorityReason,
  ProjectHealth,
} from '../types'

const MS_PER_DAY = 1000 * 60 * 60 * 24

export const SEVERITY_BASE_SCORE: Record<IssueSeverity, number> = {
  Low: 15,
  Medium: 30,
  High: 45,
  Critical: 65,
}

export const PRIORITY_RANK: Record<IssuePriority, number> = {
  Low: 1,
  Medium: 2,
  High: 3,
  Critical: 4,
}

export const PRIORITY_THRESHOLDS: { min: number; label: IssuePriority }[] = [
  { min: 75, label: 'Critical' },
  { min: 50, label: 'High' },
  { min: 30, label: 'Medium' },
  { min: 0, label: 'Low' },
]

export const ENGINE_RULES = [
  {
    code: 'SEV-BASE',
    condition: 'Severity baseline score',
    detail: 'Low: +15 · Medium: +30 · High: +45 · Critical: +65',
    impact: '+15 to +65',
  },
  {
    code: 'DUE-OVD',
    condition: 'Issue is past its due date',
    detail: 'Applied to open issues whose due date has passed',
    impact: '+25',
  },
  {
    code: 'AGE-3D',
    condition: 'Open for at least 3 days',
    detail: 'Flags work that has been sitting open without resolution',
    impact: '+15',
  },
  {
    code: 'AGE-7D',
    condition: 'Open for 7+ days (stale bonus)',
    detail: 'Additional weight on long-running unresolved issues',
    impact: '+10',
  },
  {
    code: 'BUG-UNASG',
    condition: 'Unassigned bug report',
    detail: 'Open bugs without an owner need quick triage',
    impact: '+5',
  },
] as const

export function scoreToPriority(score: number): IssuePriority {
  if (score >= 75) return 'Critical'
  if (score >= 50) return 'High'
  if (score >= 30) return 'Medium'
  return 'Low'
}

function getDaysBetween(fromIso: string, toDate: Date): number {
  const start = new Date(fromIso)
  const diff = toDate.getTime() - start.getTime()
  return Math.max(0, Math.floor(diff / MS_PER_DAY))
}

function getOverdueDays(dueDateIso: string | null, now: Date): number {
  if (!dueDateIso) return 0
  const due = new Date(dueDateIso)
  // Treat due date as end of that local calendar day
  const dueEnd = new Date(due.getFullYear(), due.getMonth(), due.getDate(), 23, 59, 59)
  if (now.getTime() <= dueEnd.getTime()) return 0
  return Math.max(1, Math.ceil((now.getTime() - dueEnd.getTime()) / MS_PER_DAY))
}

export function evaluateIssuePriority(
  input: Pick<Issue, 'severity' | 'priority' | 'status' | 'type' | 'dueDate' | 'createdAt' | 'assigneeId'>,
  now: Date = new Date()
): PriorityEvaluation {
  const ageDays = getDaysBetween(input.createdAt, now)
  const isResolved = input.status === 'Done'

  if (isResolved) {
    return {
      score: 0,
      suggestedPriority: input.priority,
      isMismatch: false,
      needsEscalation: false,
      isOverdue: false,
      overdueDays: 0,
      ageDays,
      isResolved: true,
      reasons: [
        {
          rule: 'Resolved',
          detail: 'Issue is marked Done — excluded from urgency escalation.',
          points: 0,
          kind: 'info',
        },
      ],
    }
  }

  const reasons: PriorityReason[] = []
  let rawScore = SEVERITY_BASE_SCORE[input.severity]
  reasons.push({
    rule: `${input.severity} severity`,
    detail: `Baseline severity weight (${input.severity})`,
    points: SEVERITY_BASE_SCORE[input.severity],
    kind: 'base',
  })

  const overdueDays = getOverdueDays(input.dueDate, now)
  const isOverdue = overdueDays > 0
  if (isOverdue) {
    rawScore += 25
    reasons.push({
      rule: 'Overdue',
      detail: `${overdueDays} ${overdueDays === 1 ? 'day' : 'days'} past due date`,
      points: 25,
      kind: 'penalty',
    })
  }

  if (ageDays >= 3) {
    rawScore += 15
    reasons.push({
      rule: 'Aging (≥ 3 days)',
      detail: `Open for ${ageDays} days`,
      points: 15,
      kind: 'penalty',
    })
  }

  if (ageDays >= 7) {
    rawScore += 10
    reasons.push({
      rule: 'Stale (≥ 7 days)',
      detail: `Unresolved beyond one week`,
      points: 10,
      kind: 'penalty',
    })
  }

  if (input.type === 'Bug' && !input.assigneeId) {
    rawScore += 5
    reasons.push({
      rule: 'Unassigned bug',
      detail: 'Open bug currently has no developer assigned',
      points: 5,
      kind: 'penalty',
    })
  }

  const score = Math.min(100, rawScore)
  const suggestedPriority = scoreToPriority(score)
  const isMismatch = suggestedPriority !== input.priority
  const needsEscalation = PRIORITY_RANK[suggestedPriority] > PRIORITY_RANK[input.priority]

  return {
    score,
    suggestedPriority,
    isMismatch,
    needsEscalation,
    isOverdue,
    overdueDays,
    ageDays,
    reasons,
    isResolved: false,
  }
}

export function computeProjectHealth(issues: Issue[]): ProjectHealth {
  const open = issues.filter((i) => i.status !== 'Done')
  if (open.length === 0) return 'On Track'

  let overdueCount = 0
  let criticalEscalations = 0
  for (const issue of open) {
    const ev = evaluateIssuePriority(issue)
    if (ev.isOverdue) overdueCount += 1
    if (ev.suggestedPriority === 'Critical' && ev.needsEscalation) criticalEscalations += 1
  }

  if (overdueCount >= 2 || criticalEscalations >= 1) return 'Needs Attention'
  if (overdueCount === 1) return 'At Risk'
  return 'On Track'
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 14) return `${days}d ago`
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function formatShortDate(iso: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
