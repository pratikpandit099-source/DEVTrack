import { Router } from 'express'
import {
  addProjectMember,
  createProject,
  deleteProject,
  getProjectById,
  listProjects,
  removeProjectMember,
  updateProject,
} from '../controllers/projectController.js'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import {
  addMemberSchema,
  createProjectSchema,
  updateProjectSchema,
} from '../validators/projectValidator.js'

const router = Router()

router.use(requireAuth)

router.post('/', validate(createProjectSchema), createProject)
router.get('/', listProjects)
router.get('/:id', getProjectById)
router.put('/:id', validate(updateProjectSchema), updateProject)
router.delete('/:id', deleteProject)
router.post('/:id/members', validate(addMemberSchema), addProjectMember)
router.delete('/:id/members/:userId', removeProjectMember)

export default router
