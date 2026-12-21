import User from '../models/User.js'
import { verifyToken } from '../utils/jwt.js'

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || ''
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Authentication required. Missing Bearer token.',
      })
    }

    const token = authHeader.slice(7).trim()
    if (!token) {
      return res.status(401).json({
        message: 'Authentication required. Token is empty.',
      })
    }

    const payload = verifyToken(token)
    if (!payload?.sub) {
      return res.status(401).json({
        message: 'Invalid authentication token.',
      })
    }

    const user = await User.findById(payload.sub)
    if (!user) {
      return res.status(401).json({
        message: 'Account associated with this token no longer exists.',
      })
    }

    req.user = user
    return next()
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expired. Please sign in again.' })
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Invalid authentication token.' })
    }
    return next(err)
  }
}
