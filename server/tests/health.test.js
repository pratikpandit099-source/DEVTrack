import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../src/app.js'

describe('Module 1 — Express foundation', () => {
  it('GET / returns service metadata', async () => {
    const res = await request(app).get('/')
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({
      service: 'DevTrack API',
      health: '/api/health',
    })
  })

  it('GET /api/health reports degraded 503 when MongoDB is disconnected', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(503)
    expect(res.body.status).toBe('degraded')
    expect(res.body.database).toBe('disconnected')
    expect(typeof res.body.uptimeSeconds).toBe('number')
  })

  it('returns consistent 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist')
    expect(res.status).toBe(404)
    expect(res.body.message).toContain('Route not found')
  })

  it('rejects malformed JSON bodies with 400', async () => {
    const res = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{bad-json')
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('Malformed JSON request body')
  })
})
