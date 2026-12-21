import mongoose from 'mongoose'
import Activity from '../models/Activity.js'
import Comment from '../models/Comment.js'
import Issue from '../models/Issue.js'
import Project from '../models/Project.js'
import User from '../models/User.js'

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id)
}

function uniqueStringIds(ids) {
  return Array.from(new Set(ids.map((id) => String(id))))
}

async function ensureUsersExist(userIds) {
  const unique = uniqueStringIds(userIds)
  if (unique.length === 0) return { ok: true, ids: [] }

  const found = await User.find({ _id: { $in: unique } }).select('_id')
  if (found.length !== unique.length) {
    return {
      ok: false,
      message: 'One or more specified team members do not exist.',
    }
  }
  return { ok: true, ids: unique }
}

export async function createProject(req, res, next) {
  try {
    const ownerId = String(req.user._id)
    const { name, key, description, status, startDate, targetDate, memberIds } = req.body

    const mergedMembers = uniqueStringIds([ownerId, ...(memberIds || [])])
    const check = await ensureUsersExist(mergedMembers)
    if (!check.ok) {
      return res.status(400).json({ message: check.message })
    }

    const project = await Project.create({
      name,
      key,
      description,
      status,
      ...(startDate ? { startDate } : {}),
      targetDate,
      ownerId,
      memberIds: check.ids,
    })

    return res.status(201).json({ project: project.toJSON() })
  } catch (err) {
    return next(err)
  }
}

export async function listProjects(req, res, next) {
  try {
    const userId = req.user._id
    const filter = {
      $or: [{ ownerId: userId }, { memberIds: userId }],
    }

    const { status, search } = req.query
    if (status && ['Active', 'On Hold', 'Completed'].includes(String(status))) {
      filter.status = String(status)
    }

    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const regex = new RegExp(escaped, 'i')
      filter.$and = [{ $or: [{ name: regex }, { key: regex }, { description: regex }] }]
    }

    const projects = await Project.find(filter).sort({ createdAt: -1 })
    return res.status(200).json({
      projects: projects.map((p) => p.toJSON()),
    })
  } catch (err) {
    return next(err)
  }
}

export async function getProjectById(req, res, next) {
  try {
    const { id } = req.params
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid project ID format.' })
    }

    const project = await Project.findById(id)
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' })
    }

    if (!project.isMember(req.user._id)) {
      return res.status(403).json({
        message: 'Access denied. You are not a member of this project.',
      })
    }

    return res.status(200).json({ project: project.toJSON() })
  } catch (err) {
    return next(err)
  }
}

export async function updateProject(req, res, next) {
  try {
    const { id } = req.params
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid project ID format.' })
    }

    const project = await Project.findById(id)
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' })
    }

    if (!project.isMember(req.user._id)) {
      return res.status(403).json({
        message: 'Access denied. You are not a member of this project.',
      })
    }

    const { name, key, description, status, targetDate, memberIds } = req.body
    if (name !== undefined) project.name = name
    if (key !== undefined) project.key = key
    if (description !== undefined) project.description = description
    if (status !== undefined) project.status = status
    if (targetDate !== undefined) project.targetDate = targetDate

    if (memberIds !== undefined) {
      const merged = uniqueStringIds([project.ownerId, ...memberIds])
      const check = await ensureUsersExist(merged)
      if (!check.ok) {
        return res.status(400).json({ message: check.message })
      }
      project.memberIds = check.ids
    }

    await project.save()
    return res.status(200).json({ project: project.toJSON() })
  } catch (err) {
    return next(err)
  }
}

export async function deleteProject(req, res, next) {
  try {
    const { id } = req.params
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid project ID format.' })
    }

    const project = await Project.findById(id)
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' })
    }

    if (!project.isOwner(req.user._id)) {
      return res.status(403).json({
        message: 'Only the project owner can delete this project.',
      })
    }

    const projectIssues = await Issue.find({ projectId: project._id }).select('_id')
    const issueIds = projectIssues.map((i) => i._id)
    if (issueIds.length > 0) {
      await Activity.deleteMany({ issueId: { $in: issueIds } })
      await Comment.deleteMany({ issueId: { $in: issueIds } })
      await Issue.deleteMany({ _id: { $in: issueIds } })
    }

    await project.deleteOne()
    return res.status(200).json({
      message: 'Project deleted successfully.',
      deletedProjectId: id,
    })
  } catch (err) {
    return next(err)
  }
}

export async function addProjectMember(req, res, next) {
  try {
    const { id } = req.params
    const { userId } = req.body
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid project ID format.' })
    }

    const project = await Project.findById(id)
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' })
    }

    if (!project.isMember(req.user._id)) {
      return res.status(403).json({
        message: 'Access denied. You are not a member of this project.',
      })
    }

    const userExists = await User.exists({ _id: userId })
    if (!userExists) {
      return res.status(404).json({ message: 'User not found.' })
    }

    project.memberIds = uniqueStringIds([...project.memberIds, userId])
    await project.save()

    return res.status(200).json({ project: project.toJSON() })
  } catch (err) {
    return next(err)
  }
}

export async function removeProjectMember(req, res, next) {
  try {
    const { id, userId } = req.params
    if (!isValidObjectId(id) || !isValidObjectId(userId)) {
      return res.status(400).json({ message: 'Invalid ID format.' })
    }

    const project = await Project.findById(id)
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' })
    }

    if (!project.isMember(req.user._id)) {
      return res.status(403).json({
        message: 'Access denied. You are not a member of this project.',
      })
    }

    if (project.isOwner(userId)) {
      return res.status(400).json({
        message: 'The project owner cannot be removed from the project.',
      })
    }

    project.memberIds = project.memberIds.filter((m) => String(m) !== String(userId))
    await project.save()

    return res.status(200).json({ project: project.toJSON() })
  } catch (err) {
    return next(err)
  }
}
