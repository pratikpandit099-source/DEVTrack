import {
  AlertCircle,
  Bug,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ChevronsUp,
  Circle,
  Minus,
  Wrench,
} from 'lucide-react'
import type {
  IssuePriority,
  IssueSeverity,
  IssueStatus,
  IssueType,
  ProjectHealth,
  ProjectStatus,
  User,
} from '../../types'

export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="24" height="24" rx="5.5" fill="#111827" />
      <rect x="5" y="6" width="8" height="3.2" rx="1" fill="#FFFFFF" />
      <rect x="5" y="10.9" width="14" height="3.2" rx="1" fill="#60A5FA" />
      <rect x="5" y="15.8" width="10.5" height="3.2" rx="1" fill="#9CA3AF" />
    </svg>
  )
}

const STATUS_STYLES: Record<IssueStatus, { dot: string; bg: string; text: string; border: string }> = {
  Todo: {
    dot: 'bg-slate-400',
    bg: 'bg-slate-50',
    text: 'text-slate-700',
    border: 'border-slate-200',
  },
  'In Progress': {
    dot: 'bg-blue-600',
    bg: 'bg-blue-50/70',
    text: 'text-blue-700',
    border: 'border-blue-200/80',
  },
  'In Review': {
    dot: 'bg-amber-500',
    bg: 'bg-amber-50/70',
    text: 'text-amber-800',
    border: 'border-amber-200/80',
  },
  Done: {
    dot: 'bg-emerald-600',
    bg: 'bg-emerald-50/70',
    text: 'text-emerald-800',
    border: 'border-emerald-200/80',
  },
}

export function StatusBadge({ status }: { status: IssueStatus }) {
  const s = STATUS_STYLES[status]
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11.5px] font-medium leading-4 ${s.bg} ${s.text} ${s.border}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  )
}

const PRIORITY_STYLES: Record<IssuePriority, { text: string; bg: string; border: string }> = {
  Low: { text: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-200' },
  Medium: { text: 'text-amber-800', bg: 'bg-amber-50/60', border: 'border-amber-200/70' },
  High: { text: 'text-orange-800', bg: 'bg-orange-50/70', border: 'border-orange-200/80' },
  Critical: { text: 'text-red-700', bg: 'bg-red-50/80', border: 'border-red-200' },
}

export function PriorityBadge({ priority, compact = false }: { priority: IssuePriority; compact?: boolean }) {
  const s = PRIORITY_STYLES[priority]
  const icon =
    priority === 'Critical' ? (
      <AlertCircle className="h-3 w-3 shrink-0" />
    ) : priority === 'High' ? (
      <ChevronsUp className="h-3 w-3 shrink-0" />
    ) : priority === 'Medium' ? (
      <ChevronUp className="h-3 w-3 shrink-0" />
    ) : (
      <ChevronDown className="h-3 w-3 shrink-0" />
    )

  if (compact) {
    return (
      <span className={`inline-flex items-center gap-1 text-[12px] font-medium ${s.text}`}>
        {icon}
        {priority}
      </span>
    )
  }

  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11.5px] font-medium leading-4 ${s.bg} ${s.text} ${s.border}`}
    >
      {icon}
      {priority}
    </span>
  )
}

export function SeverityBadge({ severity }: { severity: IssueSeverity }) {
  const colorMap: Record<IssueSeverity, string> = {
    Low: 'text-slate-500',
    Medium: 'text-amber-700',
    High: 'text-orange-700',
    Critical: 'text-red-700',
  }
  const barColor: Record<IssueSeverity, string> = {
    Low: 'bg-slate-400',
    Medium: 'bg-amber-500',
    High: 'bg-orange-500',
    Critical: 'bg-red-600',
  }
  const bars = severity === 'Critical' ? 4 : severity === 'High' ? 3 : severity === 'Medium' ? 2 : 1
  return (
    <span className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${colorMap[severity]}`}>
      <span className="inline-flex items-end gap-[2px]" aria-hidden="true">
        {[1, 2, 3, 4].map((level) => (
          <span
            key={level}
            className={`w-[3px] rounded-[1px] ${level <= bars ? barColor[severity] : 'bg-slate-200'}`}
            style={{ height: `${level * 2.5 + 3}px` }}
          />
        ))}
      </span>
      {severity}
    </span>
  )
}

export function IssueTypeIcon({ type, showLabel = false }: { type: IssueType; showLabel?: boolean }) {
  const meta =
    type === 'Bug'
      ? { Icon: Bug, color: 'text-red-600' }
      : type === 'Improvement'
        ? { Icon: Wrench, color: 'text-blue-600' }
        : { Icon: CheckSquare, color: 'text-slate-500' }
  const { Icon, color } = meta
  return (
    <span className="inline-flex items-center gap-1.5" title={type}>
      <Icon className={`h-3.5 w-3.5 shrink-0 ${color}`} />
      {showLabel && <span className="text-[12px] text-slate-600">{type}</span>}
    </span>
  )
}

export function ProjectHealthBadge({ health }: { health: ProjectHealth }) {
  const style =
    health === 'On Track'
      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
      : health === 'At Risk'
        ? 'border-amber-200 bg-amber-50/70 text-amber-800'
        : 'border-red-200 bg-red-50/80 text-red-700'
  const dot =
    health === 'On Track' ? 'bg-emerald-600' : health === 'At Risk' ? 'bg-amber-500' : 'bg-red-600'
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11.5px] font-medium leading-4 ${style}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {health}
    </span>
  )
}

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const style =
    status === 'Active'
      ? 'border-blue-200/80 bg-blue-50/70 text-blue-700'
      : status === 'Completed'
        ? 'border-emerald-200/80 bg-emerald-50/70 text-emerald-800'
        : 'border-slate-200 bg-slate-100 text-slate-600'
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11.5px] font-medium leading-4 ${style}`}
    >
      {status === 'Active' ? <Circle className="h-2 w-2 fill-blue-600 text-blue-600" /> : <Minus className="h-2.5 w-2.5" />}
      {status}
    </span>
  )
}

export function Avatar({
  user,
  size = 'sm',
}: {
  user?: Pick<User, 'name' | 'initials' | 'avatarColor'>
  size?: 'xs' | 'sm' | 'md' | 'lg'
}) {
  const dims =
    size === 'xs'
      ? 'h-5 w-5 text-[9.5px]'
      : size === 'sm'
        ? 'h-6 w-6 text-[10.5px]'
        : size === 'md'
          ? 'h-8 w-8 text-[12px]'
          : 'h-12 w-12 text-[15px]'

  if (!user) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-slate-300 bg-slate-50 font-medium text-slate-400 ${dims}`}
        title="Unassigned"
      >
        ?
      </span>
    )
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-tight text-white ring-1 ring-white ${dims}`}
      style={{ backgroundColor: user.avatarColor }}
      title={user.name}
    >
      {user.initials}
    </span>
  )
}

export function AvatarStack({ users, max = 3 }: { users: User[]; max?: number }) {
  const shown = users.slice(0, max)
  const extra = users.length - shown.length
  return (
    <div className="flex items-center -space-x-1.5">
      {shown.map((u) => (
        <Avatar key={u.id} user={u} size="sm" />
      ))}
      {extra > 0 && (
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600 ring-1 ring-white">
          +{extra}
        </span>
      )}
    </div>
  )
}
