export function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  })
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || err.status || 500
  let message = err.message || 'Internal server error'
  let errors

  // Malformed MongoDB ObjectId
  if (err.name === 'CastError') {
    statusCode = 400
    message = `Invalid ${err.path || 'identifier'} format`
  }

  // Mongoose duplicate key violation
  if (err.code === 11000) {
    statusCode = 409
    const field = Object.keys(err.keyPattern || {})[0] || 'field'
    message = `A record with this ${field} already exists`
  }

  // Mongoose validation error
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400
    message = 'Validation failed'
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }))
  }

  // JWT auth errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401
    message = 'Invalid authentication token'
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401
    message = 'Authentication token expired'
  }

  // Invalid JSON body from express.json()
  if (err instanceof SyntaxError && 'body' in err) {
    statusCode = 400
    message = 'Malformed JSON request body'
  }

  if (statusCode >= 500) {
    console.error('[error]', err)
  }

  const payload = { message }
  if (errors) payload.errors = errors
  if (process.env.NODE_ENV !== 'production' && statusCode >= 500 && err.stack) {
    payload.stack = err.stack
  }

  res.status(statusCode).json(payload)
}
