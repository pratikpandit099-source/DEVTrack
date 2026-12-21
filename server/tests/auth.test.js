import 'dotenv/config'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { connectDB, disconnectDB } from '../src/config/db.js'
import User from '../src/models/User.js'

const TEST_EMAIL = `vitest-auth-${Date.now()}@devtrack.test`
const TEST_PASSWORD = 'StrongPassword123!'
let authToken = ''

describe('Module 2 — Authentication & User Accounts', () => {
  beforeAll(async () => {
    await connectDB()
  })

  afterAll(async () => {
    await User.deleteMany({ email: TEST_EMAIL })
    await disconnectDB()
  })

  it('rejects registration with an invalid email (400)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'not-an-email',
      password: TEST_PASSWORD,
    })
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('Validation failed')
    expect(res.body.errors.some((e) => e.field === 'email')).toBe(true)
  })

  it('rejects registration with a short password (400)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: TEST_EMAIL,
      password: '123',
    })
    expect(res.status).toBe(400)
    expect(res.body.errors.some((e) => e.field === 'password')).toBe(true)
  })

  it('blocks GET /api/auth/me without a Bearer token (401)', async () => {
    const res = await request(app).get('/api/auth/me')
    expect(res.status).toBe(401)
  })

  it('blocks GET /api/auth/me with an invalid JWT (401)', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token')
    expect(res.status).toBe(401)
  })

  it('registers a valid user, hashes password, and never returns password (201)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Vitest Engineer',
      email: TEST_EMAIL.toUpperCase(),
      password: TEST_PASSWORD,
      role: 'Developer',
    })

    expect(res.status).toBe(201)
    expect(typeof res.body.token).toBe('string')
    expect(res.body.user).toMatchObject({
      name: 'Vitest Engineer',
      email: TEST_EMAIL,
      role: 'Developer',
      initials: 'VE',
    })
    expect(res.body.user.password).toBeUndefined()
    expect(res.body.user.id).toBeTruthy()

    const stored = await User.findOne({ email: TEST_EMAIL }).select('+password')
    expect(stored).not.toBeNull()
    expect(stored.password).not.toBe(TEST_PASSWORD)
    expect(stored.password.startsWith('$2')).toBe(true)

    authToken = res.body.token
  })

  it('rejects duplicate email registration (409)', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Duplicate User',
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
    })
    expect(res.status).toBe(409)
  })

  it('rejects login with an incorrect password (401)', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: TEST_EMAIL,
      password: 'WrongPassword!',
    })
    expect(res.status).toBe(401)
    expect(res.body.message).toBe('Invalid email or password.')
  })

  it('logs in with valid credentials and returns JWT (200)', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: TEST_EMAIL,
      password: TEST_PASSWORD,
    })
    expect(res.status).toBe(200)
    expect(typeof res.body.token).toBe('string')
    expect(res.body.user.password).toBeUndefined()
    authToken = res.body.token
  })

  it('returns the logged-in user for GET /api/auth/me (200)', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`)
    expect(res.status).toBe(200)
    expect(res.body.user.email).toBe(TEST_EMAIL)
    expect(res.body.user.password).toBeUndefined()
  })

  it('updates profile fields for PUT /api/auth/me and recomputes initials (200)', async () => {
    const res = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        name: 'Asha Rao',
        title: 'API Engineer',
        role: 'Lead',
      })
    expect(res.status).toBe(200)
    expect(res.body.user).toMatchObject({
      name: 'Asha Rao',
      initials: 'AR',
      title: 'API Engineer',
      role: 'Lead',
    })
  })

  it('lists safe users directory for GET /api/auth/users (200)', async () => {
    const res = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${authToken}`)
    expect(res.status).toBe(200)
    expect(Array.isArray(res.body.users)).toBe(true)
    expect(res.body.users.some((u) => u.email === TEST_EMAIL)).toBe(true)
    expect(res.body.users.every((u) => u.password === undefined)).toBe(true)
  })
})
