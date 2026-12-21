import { Router } from 'express'
import {
  getDashboardStats,
  getRecentIssues,
} from '../controllers/dashboardController.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

router.use(requireAuth)

router.get('/stats', getDashboardStats)
router.get('/recent-issues', getRecentIssues)

export default router
