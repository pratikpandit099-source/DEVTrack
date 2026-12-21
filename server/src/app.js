import cors from 'cors'
import express from 'express'
import { getDatabaseStatus } from './config/db.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import authRoutes from './routes/authRoutes.js'
import dashboardRoutes from './routes/dashboardRoutes.js'
import issueRoutes from './routes/issueRoutes.js'
import projectRoutes from './routes/projectRoutes.js'

const app = express()

app.disable('x-powered-by')

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server, curl, and Postman requests without an Origin header
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      const err = new Error(`CORS policy blocked origin: ${origin}`)
      err.statusCode = 403
      return callback(err)
    },
    credentials: true,
  })
)

app.use(express.json({ limit: '1mb' }))

app.get('/', (_req, res) => {
  res.json({
    service: 'DevTrack API',
    version: '1.0.0',
    health: '/api/health',
  })
})

app.get('/api/health', (_req, res) => {
  const dbStatus = getDatabaseStatus()
  const isHealthy = dbStatus === 'connected'

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'degraded',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    database: dbStatus,
  })
})

// Module routes
app.use('/api/auth', authRoutes)
app.use('/api/projects', projectRoutes)
app.use('/api/issues', issueRoutes)
app.use('/api/dashboard', dashboardRoutes)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
