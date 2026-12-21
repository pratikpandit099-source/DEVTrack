import mongoose from 'mongoose'
import Comment from '../models/Comment.js'
import Issue from '../models/Issue.js'
import Project from '../models/Project.js'

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id)
}

async function resolveAccessibleIssue(issueId, userId) {
  if (!isValidObjectId(issueId)) {
    return { errorStatus: 400, errorMessage: 'Invalid issue ID format.' }
  }
  const issue = await Issue.findById(issueId)
  if (!issue) {
    return { errorStatus: 404, errorMessage: 'Issue not found.' }
  }
  const project = await Project.findById(issue.projectId)
  if (!project || !project.isMember(userId)) {
    return {
      errorStatus: 403,
      errorMessage: 'Access denied. You are not a member of this project.',
    }
  }
  return { issue, project }
}

export async function listComments(req, res, next) {
  try {
    const resolved = await resolveAccessibleIssue(req.params.id, req.user._id)
    if (resolved.errorStatus) {
      return res.status(resolved.errorStatus).json({ message: resolved.errorMessage })
    }

    const comments = await Comment.find({ issueId: resolved.issue._id }).sort({
      createdAt: 1,
    })

    return res.status(200).json({
      comments: comments.map((c) => c.toJSON()),
    })
  } catch (err) {
    return next(err)
  }
}

export async function createComment(req, res, next) {
  try {
    const resolved = await resolveAccessibleIssue(req.params.id, req.user._id)
    if (resolved.errorStatus) {
      return res.status(resolved.errorStatus).json({ message: resolved.errorMessage })
    }

    const comment = await Comment.create({
      issueId: resolved.issue._id,
      userId: req.user._id,
      text: req.body.text,
    })

    resolved.issue.updatedAt = comment.createdAt
    await resolved.issue.save()

    return res.status(201).json({
      comment: comment.toJSON(),
    })
  } catch (err) {
    return next(err)
  }
}

export async function deleteComment(req, res, next) {
  try {
    const { id, commentId } = req.params
    if (!isValidObjectId(commentId)) {
      return res.status(400).json({ message: 'Invalid comment ID format.' })
    }

    const resolved = await resolveAccessibleIssue(id, req.user._id)
    if (resolved.errorStatus) {
      return res.status(resolved.errorStatus).json({ message: resolved.errorMessage })
    }

    const comment = await Comment.findOne({
      _id: commentId,
      issueId: resolved.issue._id,
    })
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found.' })
    }

    const isAuthor = String(comment.userId) === String(req.user._id)
    const isProjectOwner = resolved.project.isOwner(req.user._id)
    if (!isAuthor && !isProjectOwner) {
      return res.status(403).json({
        message: 'Only the comment author or project owner can delete this comment.',
      })
    }

    await comment.deleteOne()
    return res.status(200).json({
      message: 'Comment deleted successfully.',
      deletedCommentId: commentId,
    })
  } catch (err) {
    return next(err)
  }
}
