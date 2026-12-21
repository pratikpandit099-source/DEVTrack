import 'dotenv/config'
import app from './app.js'
import { connectDB, disconnectDB } from './config/db.js'

const PORT = Number(process.env.PORT) || 5000

async function startServer() {
  try {
    await connectDB()
    const server = app.listen(PORT, () => {
      console.log(`[server] DevTrack API listening on http://localhost:${PORT}`)
    })

    const shutdown = async (signal) => {
      console.log(`\n[server] Received ${signal}. Shutting down gracefully...`)
      server.close(async () => {
        await disconnectDB()
        process.exit(0)
      })
    }

    process.on('SIGINT', () => shutdown('SIGINT'))
    process.on('SIGTERM', () => shutdown('SIGTERM'))
  } catch (err) {
    console.error('[server] Startup failed:', err.message)
    process.exit(1)
  }
}

startServer()
