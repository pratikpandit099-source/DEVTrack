import jwt from 'jsonwebtoken'

function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 8) {
    throw new Error('JWT_SECRET is missing or too short in environment configuration')
  }
  return secret
}

export function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, getJwtSecret(), {
    expiresIn: '7d',
  })
}

export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret())
}
