import Issue from '../models/Issue.js'
import Project from '../models/Project.js'
import User from '../models/User.js'
import {
  computeProjectHealth,
  evaluateIssuePriority,
} from '../services/priorityEngine.js'

const STATUSES = ['Todo', 'In Progress', 'In Review', 'Done']

async function getScopedProjects(userId) {
  return Project.find({
    $or: [{ ownerId: userId }, { memberIds: userId }],
  }).sort({ createdAt: -1 })
}

export async function getDashboardStats(req, res, next) {
  try {
    const projects = await getScopedProjects(req.user._id)
    const projectIds = projects.map((p) => p._id)

    const issueDocs =
      projectIds.length > 0
        ? await Issue.find({ projectId: { $in: projectIds } }).sort({ updatedAt: -1 })
        : []

    const issues = issueDocs.map((doc) => {
      const json = doc.toJSON()
      return {
        ...json,
        priorityEvaluation: evaluateIssuePriority(json),
      }
    })

    const activeProjects = projects.filter((p) => p.status === 'Active').length
    const totalIssues = issues.length
    const doneIssues = issues.filter((i) => i.status === 'Done').length
    const openIssues = totalIssues - doneIssues
    const inReviewIssues = issues.filter((i) => i.status === 'In Review').length
    const overdueIssues = issues.filter((i) => i.priorityEvaluation.isOverdue).length
    const completionRate =
      totalIssues > 0 ? Math.round((doneIssues / totalIssues) * 100) : 0

    const statusBreakdown = STATUSES.reduce((acc, status) => {
      acc[status] = issues.filter((i) => i.status === status).length
      return acc
    }, {})

    const escalations = issues
      .filter(
        (i) => i.priorityEvaluation.needsEscalation && !i.priorityEvaluation.isResolved
      )
      .sort((a, b) => b.priorityEvaluation.score - a.priorityEvaluation.score)

    const memberIdSet = new Set()
    for (const p of projects) {
      memberIdSet.add(String(p.ownerId))
      for (const m of p.memberIds) memberIdSet.add(String(m))
    }
    const members =
      memberIdSet.size > 0
        ? await User.find({ _id: { $in: Array.from(memberIdSet) } })
        : []

    const workload = members
      .map((member) => {
        const safeUser = member.toJSON()
        const assignedOpen = issues.filter(
          (i) => i.assigneeId === safeUser.id && i.status !== 'Done'
        )
        const overdueCount = assignedOpen.filter(
          (i) => i.priorityEvaluation.isOverdue
        ).length
        return {
          user: safeUser,
          openCount: assignedOpen.length,
          overdueCount,
        }
      })
      .sort((a, b) => b.openCount - a.openCount)

    const projectHealth = projects.map((project) => {
      const pid = String(project._id)
      const pIssues = issues.filter((i) => i.projectId === pid)
      const pDone = pIssues.filter((i) => i.status === 'Done').length
      const pOpen = pIssues.length - pDone
      const pOverdue = pIssues.filter((i) => i.priorityEvaluation.isOverdue).length
      return {
        projectId: pid,
        key: project.key,
        name: project.name,
        status: project.status,
        health: computeProjectHealth(pIssues),
        openCount: pOpen,
        doneCount: pDone,
        overdueCount: pOverdue,
      }
    })

    return res.status(200).json({
      totalProjects: projects.length,
      activeProjects,
      totalIssues,
      openIssues,
      doneIssues,
      inReviewIssues,
      overdueIssues,
      completionRate,
      statusBreakdown,
      escalations,
      workload,
      projectHealth,
    })
  } catch (err) {
    return next(err)
  }
}

export async function getRecentIssues(req, res, next) {
  try {
    const rawLimit = Number(req.query.limit)
    const limit = Number.isFinite(rawLimit)
      ? Math.min(25, Math.max(1, Math.floor(rawLimit)))
      : 6

    const projects = await getScopedProjects(req.user._id)
    const projectIds = projects.map((p) => p._id)

    const docs =
      projectIds.length > 0
        ? await Issue.find({ projectId: { $in: projectIds } })
            .sort({ updatedAt: -1 })
            .limit(limit)
        : []

    const issues = docs.map((doc) => {
      const json = doc.toJSON()
      return {
        ...json,
        priorityEvaluation: evaluateIssuePriority(json),
      }
    })

    return res.status(200).json({ issues })
  } catch (err) {
    return next(err)
  }
}
