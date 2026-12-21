import mongoose from 'mongoose'

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

export function getDatabaseStatus() {
  return READY_STATES[mongoose.connection.readyState] || 'unknown'
}

export async function connectDB() {
  const uri = process.env.MONGO_URI
  if (!uri) {
    throw new Error('MONGO_URI is not defined in server/.env')
  }

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB connection lost')
  })

  mongoose.connection.on('reconnected', () => {
    console.log('[db] MongoDB connection restored')
  })

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  })

  console.log(`[db] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`)
  return conn
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close()
    console.log('[db] MongoDB connection closed cleanly')
  }
}
