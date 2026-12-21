import { Router } from 'express'
import {
  createComment,
  deleteComment,
  listComments,
} from '../controllers/commentController.js'
import {
  createIssue,
  deleteIssue,
  getIssueById,
  listIssues,
  updateIssue,
} from '../controllers/issueController.js'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { createCommentSchema } from '../validators/commentValidator.js'
import { createIssueSchema, updateIssueSchema } from '../validators/issueValidator.js'

const router = Router()

router.use(requireAuth)

router.post('/', validate(createIssueSchema), createIssue)
router.get('/', listIssues)
router.get('/:id', getIssueById)
router.put('/:id', validate(updateIssueSchema), updateIssue)
router.delete('/:id', deleteIssue)
router.get('/:id/comments', listComments)
router.post('/:id/comments', validate(createCommentSchema), createComment)
router.delete('/:id/comments/:commentId', deleteComment)

export default router
