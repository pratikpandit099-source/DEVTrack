import { CheckCircle2, Gauge } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Avatar,
  IssueTypeIcon,
  PriorityBadge,
  StatusBadge,
} from '../components/ui/Badges'
import { useApp } from '../context/AppContext'
import {
  ENGINE_RULES,
  evaluateIssuePriority,
  PRIORITY_THRESHOLDS,
} from '../utils/priorityEngine'

export function PriorityQueuePage() {
  const { issues, getProjectById, getUserById, updateIssue, pushToast } = useApp()
  const [filter, setFilter] = useState<'all' | 'escalations'>('all')

  const ranked = useMemo(() => {
    return issues
      .filter((i) => i.status !== 'Done')
      .map((issue) => ({ issue, ev: evaluateIssuePriority(issue) }))
      .sort((a, b) => b.ev.score - a.ev.score)
  }, [issues])

  const escalations = useMemo(
    () => ranked.filter((x) => x.ev.needsEscalation),
    [ranked]
  )

  const displayed = filter === 'escalations' ? escalations : ranked

  const applyAll = () => {
    escalations.forEach(({ issue, ev }) => {
      updateIssue(
        issue.id,
        { priority: ev.suggestedPriority },
        `applied suggested priority ${ev.suggestedPriority} (score ${ev.score})`
      )
    })
    pushToast(`Applied ${escalations.length} priority suggestions`)
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[20px] font-semibold tracking-tight text-slate-900">
              Smart Priority Engine
            </h1>
            <span className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
              Rule-Based
            </span>
          </div>
          <p className="mt-0.5 text-[13px] text-slate-500">
            Deterministic urgency scoring based on severity, issue age, due dates, and ownership—users always retain final priority control.
          </p>
        </div>

        {escalations.length > 0 && (
          <button
            type="button"
            onClick={applyAll}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-slate-900 px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-slate-800"
          >
            Apply all escalations ({escalations.length})
          </button>
        )}
      </div>

      {/* Transparent Rules Reference */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:col-span-8">
          <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
            <Gauge className="h-4 w-4 text-slate-600" />
            <h2 className="text-[13.5px] font-semibold text-slate-900">Scoring Rules</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-medium text-slate-500">
                  <th className="py-2 pl-4 pr-3">Rule</th>
                  <th className="px-3 py-2">Condition</th>
                  <th className="py-2 pl-3 pr-4 text-right">Weight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[12.5px]">
                {ENGINE_RULES.map((rule) => (
                  <tr key={rule.code}>
                    <td className="py-2.5 pl-4 pr-3 font-mono text-[11.5px] font-medium text-slate-500">
                      {rule.code}
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-slate-800">{rule.condition}</p>
                      <p className="text-[11.5px] text-slate-500">{rule.detail}</p>
                    </td>
                    <td className="whitespace-nowrap py-2.5 pl-3 pr-4 text-right font-mono text-[12px] font-semibold text-slate-800 tabular-nums">
                      {rule.impact}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 lg:col-span-4">
          <h2 className="text-[13.5px] font-semibold text-slate-900">Priority Thresholds</h2>
          <p className="mt-0.5 text-[12px] text-slate-500">
            Total score is capped at 100 and mapped to a suggested priority band.
          </p>
          <div className="mt-3.5 space-y-2">
            {PRIORITY_THRESHOLDS.map((t, idx) => {
              const upper = idx === 0 ? 100 : PRIORITY_THRESHOLDS[idx - 1].min - 1
              return (
                <div
                  key={t.label}
                  className="flex items-center justify-between rounded-md border border-slate-100 bg-slate-50/70 px-3 py-2"
                >
                  <PriorityBadge priority={t.label} />
                  <span className="font-mono text-[12px] font-medium text-slate-700 tabular-nums">
                    {t.min} – {upper} pts
                  </span>
                </div>
              )
            })}
          </div>
          <p className="mt-3 text-[11.5px] leading-relaxed text-slate-500">
            Issues marked <strong className="font-medium text-slate-700">Done</strong> are automatically excluded from escalation alerts.
          </p>
        </div>
      </div>

      {/* Ranked Queue */}
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <h2 className="text-[13.5px] font-semibold text-slate-900">
            Ranked Open Issues ({displayed.length})
          </h2>
          <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded px-2.5 py-1 text-[12px] font-medium ${
                filter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              All open ({ranked.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('escalations')}
              className={`rounded px-2.5 py-1 text-[12px] font-medium ${
                filter === 'escalations'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Needs escalation ({escalations.length})
            </button>
          </div>
        </div>

        {displayed.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600" />
            <p className="mt-2 text-[13.5px] font-medium text-slate-900">
              No escalations pending
            </p>
            <p className="mt-0.5 text-[12.5px] text-slate-500">
              Every open issue matches or exceeds the priority recommended by the engine.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11.5px] font-medium text-slate-500">
                  <th className="py-2.5 pl-4 pr-3">Score</th>
                  <th className="px-3 py-2.5">Issue</th>
                  <th className="px-3 py-2.5">Contributing Factors</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Assigned</th>
                  <th className="px-3 py-2.5">Suggested</th>
                  <th className="py-2.5 pl-3 pr-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {displayed.map(({ issue, ev }) => {
                  const project = getProjectById(issue.projectId)
                  const assignee = getUserById(issue.assigneeId)
                  return (
                    <tr key={issue.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap py-3 pl-4 pr-3">
                        <div className="flex items-center gap-2">
                          <span className="w-7 font-mono text-[13px] font-semibold text-slate-900 tabular-nums">
                            {ev.score}
                          </span>
                          <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${
                                ev.score >= 75
                                  ? 'bg-red-600'
                                  : ev.score >= 50
                                    ? 'bg-orange-500'
                                    : ev.score >= 30
                                      ? 'bg-amber-500'
                                      : 'bg-slate-400'
                              }`}
                              style={{ width: `${ev.score}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <Link
                          to={`/issues/${issue.id}`}
                          className="group flex items-center gap-2"
                        >
                          <IssueTypeIcon type={issue.type} />
                          <span className="font-mono text-[11.5px] font-medium text-slate-500">
                            {issue.key}
                          </span>
                          <span className="max-w-[230px] truncate font-medium text-slate-900 group-hover:text-blue-700">
                            {issue.title}
                          </span>
                        </Link>
                        <div className="mt-1 flex items-center gap-2 pl-6 text-[11.5px] text-slate-400">
                          <span>{project?.name}</span>
                          <span>·</span>
                          <Avatar user={assignee} size="xs" />
                          <span>{assignee?.name.split(' ')[0] ?? 'Unassigned'}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          {ev.reasons.map((r) => (
                            <span
                              key={r.rule}
                              className={`rounded border px-1.5 py-[1px] text-[11px] tabular-nums ${
                                r.kind === 'penalty'
                                  ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                                  : 'border-slate-200 bg-slate-50 text-slate-600'
                              }`}
                            >
                              {r.rule} +{r.points}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={issue.status} />
                      </td>
                      <td className="px-3 py-3">
                        <PriorityBadge priority={issue.priority} compact />
                      </td>
                      <td className="px-3 py-3">
                        <PriorityBadge priority={ev.suggestedPriority} />
                      </td>
                      <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right">
                        {ev.isMismatch ? (
                          <button
                            type="button"
                            onClick={() =>
                              updateIssue(
                                issue.id,
                                { priority: ev.suggestedPriority },
                                `applied suggested priority ${ev.suggestedPriority} (score ${ev.score})`
                              )
                            }
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[12px] font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                          >
                            Apply
                          </button>
                        ) : (
                          <span className="text-[12px] font-medium text-emerald-700">
                            Aligned
                          </span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
