import { describe, expect, it } from 'vitest'
import {
  computeProjectHealth,
  evaluateIssuePriority,
  scoreToPriority,
} from '../src/services/priorityEngine.js'

const FIXED_NOW = new Date('2026-12-21T12:00:00Z')

function daysBefore(days) {
  const d = new Date(FIXED_NOW)
  d.setUTCDate(d.getUTCDate() - days)
  return d.toISOString()
}

function dateOffset(days) {
  const d = new Date(FIXED_NOW)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

describe('Module 4 — Smart Priority Engine', () => {
  it('maps scores to the exact priority threshold bands', () => {
    expect(scoreToPriority(0)).toBe('Low')
    expect(scoreToPriority(29)).toBe('Low')
    expect(scoreToPriority(30)).toBe('Medium')
    expect(scoreToPriority(49)).toBe('Medium')
    expect(scoreToPriority(50)).toBe('High')
    expect(scoreToPriority(74)).toBe('High')
    expect(scoreToPriority(75)).toBe('Critical')
    expect(scoreToPriority(100)).toBe('Critical')
  })

  it('scores fresh assigned issues purely by severity baseline', () => {
    const cases = [
      { severity: 'Low', expectedScore: 15, expectedPriority: 'Low' },
      { severity: 'Medium', expectedScore: 30, expectedPriority: 'Medium' },
      { severity: 'High', expectedScore: 45, expectedPriority: 'Medium' },
      { severity: 'Critical', expectedScore: 65, expectedPriority: 'High' },
    ]

    for (const c of cases) {
      const ev = evaluateIssuePriority(
        {
          severity: c.severity,
          priority: 'Low',
          status: 'Todo',
          type: 'Task',
          assigneeId: 'u-1',
          dueDate: dateOffset(5),
          createdAt: daysBefore(0),
        },
        FIXED_NOW
      )
      expect(ev.score).toBe(c.expectedScore)
      expect(ev.suggestedPriority).toBe(c.expectedPriority)
      expect(ev.isOverdue).toBe(false)
      expect(ev.isResolved).toBe(false)
    }
  })

  it('adds overdue (+25) and aging >= 3d (+15) bonuses to escalate priority', () => {
    const ev = evaluateIssuePriority(
      {
        severity: 'High',
        priority: 'High',
        status: 'In Progress',
        type: 'Bug',
        assigneeId: 'u-3',
        dueDate: dateOffset(-2),
        createdAt: daysBefore(5),
      },
      FIXED_NOW
    )
    // High (45) + Overdue (25) + Age>=3d (15) = 85 -> Critical
    expect(ev.score).toBe(85)
    expect(ev.suggestedPriority).toBe('Critical')
    expect(ev.needsEscalation).toBe(true)
    expect(ev.isOverdue).toBe(true)
    expect(ev.overdueDays).toBeGreaterThanOrEqual(1)
  })

  it('adds stale bonus (+10) for issues open 7+ days and unassigned bug bonus (+5)', () => {
    const ev = evaluateIssuePriority(
      {
        severity: 'Medium',
        priority: 'Low',
        status: 'Todo',
        type: 'Bug',
        assigneeId: null,
        dueDate: dateOffset(3),
        createdAt: daysBefore(8),
      },
      FIXED_NOW
    )
    // Medium (30) + Age>=3d (15) + Stale>=7d (10) + Unassigned bug (5) = 60 -> High
    expect(ev.score).toBe(60)
    expect(ev.suggestedPriority).toBe('High')
    expect(ev.reasons.map((r) => r.points)).toEqual([30, 15, 10, 5])
  })

  it('caps urgency score at 100 even when all penalties stack', () => {
    const ev = evaluateIssuePriority(
      {
        severity: 'Critical',
        priority: 'Medium',
        status: 'Todo',
        type: 'Bug',
        assigneeId: null,
        dueDate: dateOffset(-4),
        createdAt: daysBefore(10),
      },
      FIXED_NOW
    )
    // 65 + 25 + 15 + 10 + 5 = 120 -> capped at 100
    expect(ev.score).toBe(100)
    expect(ev.suggestedPriority).toBe('Critical')
  })

  it('excludes Done issues from urgency scoring and escalation', () => {
    const ev = evaluateIssuePriority(
      {
        severity: 'Critical',
        priority: 'Low',
        status: 'Done',
        type: 'Bug',
        assigneeId: null,
        dueDate: dateOffset(-10),
        createdAt: daysBefore(20),
      },
      FIXED_NOW
    )
    expect(ev.score).toBe(0)
    expect(ev.isResolved).toBe(true)
    expect(ev.needsEscalation).toBe(false)
    expect(ev.isOverdue).toBe(false)
    expect(ev.suggestedPriority).toBe('Low')
  })

  it('computes project health accurately from open issues', () => {
    const onTrack = [
      {
        severity: 'Medium',
        priority: 'Medium',
        status: 'In Progress',
        type: 'Task',
        assigneeId: 'u-1',
        dueDate: dateOffset(4),
        createdAt: daysBefore(1),
      },
    ]
    expect(computeProjectHealth(onTrack, FIXED_NOW)).toBe('On Track')

    const atRisk = [
      {
        severity: 'Low',
        priority: 'Medium',
        status: 'Todo',
        type: 'Task',
        assigneeId: 'u-1',
        dueDate: dateOffset(-2),
        createdAt: daysBefore(1),
      },
    ]
    expect(computeProjectHealth(atRisk, FIXED_NOW)).toBe('At Risk')

    const needsAttention = [
      {
        severity: 'High',
        priority: 'Medium',
        status: 'In Progress',
        type: 'Bug',
        assigneeId: 'u-1',
        dueDate: dateOffset(-2),
        createdAt: daysBefore(5),
      },
    ]
    expect(computeProjectHealth(needsAttention, FIXED_NOW)).toBe('Needs Attention')
  })
})
