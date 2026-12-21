import { Router } from 'express'
import {
  getMe,
  listUsers,
  loginUser,
  registerUser,
  updateMe,
} from '../controllers/authController.js'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import {
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../validators/authValidator.js'

const router = Router()

router.post('/register', validate(registerSchema), registerUser)
router.post('/login', validate(loginSchema), loginUser)
router.get('/me', requireAuth, getMe)
router.put('/me', requireAuth, validate(updateProfileSchema), updateMe)
router.get('/users', requireAuth, listUsers)

export default router
