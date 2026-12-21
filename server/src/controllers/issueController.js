import mongoose from 'mongoose'
import Activity from '../models/Activity.js'
import Comment from '../models/Comment.js'
import Issue from '../models/Issue.js'
import Project from '../models/Project.js'
import User from '../models/User.js'
import { evaluateIssuePriority } from '../services/priorityEngine.js'

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id)
}

function serializeIssue(issueDoc) {
  const json = issueDoc.toJSON()
  return {
    ...json,
    priorityEvaluation: evaluateIssuePriority(json),
  }
}

async function generateNextIssueKey(project) {
  const existing = await Issue.find({ projectId: project._id }).select('key')
  const maxNum = existing.reduce((acc, item) => {
    const match = String(item.key).match(/(\d+)$/)
    return match ? Math.max(acc, Number(match[1])) : acc
  }, 100)
  return `${project.key}-${maxNum + 1}`
}

async function getAccessibleProjectIds(userId) {
  const projects = await Project.find({
    $or: [{ ownerId: userId }, { memberIds: userId }],
  }).select('_id')
  return projects.map((p) => p._id)
}

export async function createIssue(req, res, next) {
  try {
    const {
      title,
      description,
      projectId,
      assigneeId,
      type,
      severity,
      priority,
      status,
      labels,
      dueDate,
    } = req.body

    const project = await Project.findById(projectId)
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' })
    }
    if (!project.isMember(req.user._id)) {
      return res.status(403).json({
        message: 'Access denied. You are not a member of this project.',
      })
    }

    if (assigneeId) {
      const exists = await User.exists({ _id: assigneeId })
      if (!exists) {
        return res.status(400).json({ message: 'Specified assignee does not exist.' })
      }
    }

    const key = await generateNextIssueKey(project)
    const issue = await Issue.create({
      key,
      title,
      description,
      projectId: project._id,
      creatorId: req.user._id,
      assigneeId: assigneeId || null,
      type,
      severity,
      priority,
      status,
      labels,
      dueDate: dueDate || null,
    })

    await Activity.create({
      issueId: issue._id,
      userId: req.user._id,
      action: `created ${issue.type.toLowerCase()} with ${issue.severity} severity`,
    })

    return res.status(201).json({ issue: serializeIssue(issue) })
  } catch (err) {
    return next(err)
  }
}

export async function listIssues(req, res, next) {
  try {
    const {
      projectId,
      status,
      priority,
      severity,
      type,
      assigneeId,
      search,
      overdue,
      flagged,
    } = req.query

    const filter = {}

    if (projectId) {
      if (!isValidObjectId(String(projectId))) {
        return res.status(400).json({ message: 'Invalid projectId filter.' })
      }
      const project = await Project.findById(String(projectId))
      if (!project) {
        return res.status(404).json({ message: 'Project not found.' })
      }
      if (!project.isMember(req.user._id)) {
        return res.status(403).json({
          message: 'Access denied. You are not a member of this project.',
        })
      }
      filter.projectId = project._id
    } else {
      const accessibleIds = await getAccessibleProjectIds(req.user._id)
      filter.projectId = { $in: accessibleIds }
    }

    if (status && ['Todo', 'In Progress', 'In Review', 'Done'].includes(String(status))) {
      filter.status = String(status)
    }
    if (priority && ['Low', 'Medium', 'High', 'Critical'].includes(String(priority))) {
      filter.priority = String(priority)
    }
    if (severity && ['Low', 'Medium', 'High', 'Critical'].includes(String(severity))) {
      filter.severity = String(severity)
    }
    if (type && ['Bug', 'Task', 'Improvement'].includes(String(type))) {
      filter.type = String(type)
    }
    if (assigneeId) {
      const rawAssignee = String(assigneeId)
      if (rawAssignee.toLowerCase() === 'unassigned') {
        filter.assigneeId = null
      } else if (isValidObjectId(rawAssignee)) {
        filter.assigneeId = rawAssignee
      } else {
        return res.status(400).json({ message: 'Invalid assigneeId filter.' })
      }
    }
    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const regex = new RegExp(escaped, 'i')
      filter.$or = [{ title: regex }, { key: regex }, { labels: regex }]
    }

    const docs = await Issue.find(filter).sort({ updatedAt: -1 })
    let issues = docs.map(serializeIssue)

    if (String(overdue) === 'true') {
      issues = issues.filter((i) => i.priorityEvaluation.isOverdue)
    }
    if (String(flagged) === 'true') {
      issues = issues.filter(
        (i) => i.priorityEvaluation.needsEscalation && !i.priorityEvaluation.isResolved
      )
    }

    return res.status(200).json({ issues })
  } catch (err) {
    return next(err)
  }
}

export async function getIssueById(req, res, next) {
  try {
    const { id } = req.params
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid issue ID format.' })
    }

    const issue = await Issue.findById(id)
    if (!issue) {
      return res.status(404).json({ message: 'Issue not found.' })
    }

    const project = await Project.findById(issue.projectId)
    if (!project || !project.isMember(req.user._id)) {
      return res.status(403).json({
        message: 'Access denied. You are not a member of this project.',
      })
    }

    const activities = await Activity.find({ issueId: issue._id }).sort({ createdAt: -1 })

    return res.status(200).json({
      issue: serializeIssue(issue),
      activities: activities.map((a) => a.toJSON()),
    })
  } catch (err) {
    return next(err)
  }
}

export async function updateIssue(req, res, next) {
  try {
    const { id } = req.params
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid issue ID format.' })
    }

    const issue = await Issue.findById(id)
    if (!issue) {
      return res.status(404).json({ message: 'Issue not found.' })
    }

    const project = await Project.findById(issue.projectId)
    if (!project || !project.isMember(req.user._id)) {
      return res.status(403).json({
        message: 'Access denied. You are not a member of this project.',
      })
    }

    const {
      title,
      description,
      assigneeId,
      type,
      severity,
      priority,
      status,
      labels,
      dueDate,
    } = req.body

    const notes = []

    if (status !== undefined && status !== issue.status) {
      notes.push(`moved status from ${issue.status} to ${status}`)
      issue.status = status
    }
    if (priority !== undefined && priority !== issue.priority) {
      notes.push(`changed priority from ${issue.priority} to ${priority}`)
      issue.priority = priority
    }
    if (severity !== undefined && severity !== issue.severity) {
      notes.push(`changed severity from ${issue.severity} to ${severity}`)
      issue.severity = severity
    }
    if (type !== undefined && type !== issue.type) {
      notes.push(`changed type from ${issue.type} to ${type}`)
      issue.type = type
    }
    if (assigneeId !== undefined) {
      const prev = issue.assigneeId ? String(issue.assigneeId) : null
      const nextVal = assigneeId || null
      if (nextVal !== prev) {
        if (nextVal) {
          const user = await User.findById(nextVal).select('name')
          if (!user) {
            return res.status(400).json({ message: 'Specified assignee does not exist.' })
          }
          notes.push(`assigned to ${user.name}`)
        } else {
          notes.push('removed assignee')
        }
        issue.assigneeId = nextVal
      }
    }
    if (dueDate !== undefined && dueDate !== issue.dueDate) {
      notes.push(dueDate ? `set due date to ${dueDate}` : 'cleared due date')
      issue.dueDate = dueDate
    }
    if (title !== undefined && title !== issue.title) {
      notes.push('updated issue title')
      issue.title = title
    }
    if (description !== undefined && description !== issue.description) {
      notes.push('updated issue description')
      issue.description = description
    }
    if (labels !== undefined) {
      issue.labels = labels
    }

    await issue.save()

    if (notes.length > 0) {
      await Activity.insertMany(
        notes.map((action) => ({
          issueId: issue._id,
          userId: req.user._id,
          action,
        }))
      )
    }

    const activities = await Activity.find({ issueId: issue._id }).sort({ createdAt: -1 })

    return res.status(200).json({
      issue: serializeIssue(issue),
      activities: activities.map((a) => a.toJSON()),
    })
  } catch (err) {
    return next(err)
  }
}

export async function deleteIssue(req, res, next) {
  try {
    const { id } = req.params
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid issue ID format.' })
    }

    const issue = await Issue.findById(id)
    if (!issue) {
      return res.status(404).json({ message: 'Issue not found.' })
    }

    const project = await Project.findById(issue.projectId)
    if (!project || !project.isMember(req.user._id)) {
      return res.status(403).json({
        message: 'Access denied. You are not a member of this project.',
      })
    }

    await Activity.deleteMany({ issueId: issue._id })
    await Comment.deleteMany({ issueId: issue._id })
    await issue.deleteOne()

    return res.status(200).json({
      message: 'Issue deleted successfully.',
      deletedIssueId: id,
    })
  } catch (err) {
    return next(err)
  }
}
