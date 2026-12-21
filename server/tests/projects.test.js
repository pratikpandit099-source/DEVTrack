import 'dotenv/config'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { connectDB, disconnectDB } from '../src/config/db.js'
import Project from '../src/models/Project.js'
import User from '../src/models/User.js'

const RUN_ID = Date.now()
const OWNER_EMAIL = `proj-owner-${RUN_ID}@devtrack.test`
const OUTSIDER_EMAIL = `proj-outsider-${RUN_ID}@devtrack.test`
const PASSWORD = 'Password123!'

let ownerToken = ''
let ownerId = ''
let outsiderToken = ''
let outsiderId = ''
let projectId = ''

describe('Module 3 — Project Management & Authorization', () => {
  beforeAll(async () => {
    await connectDB()

    const ownerRes = await request(app).post('/api/auth/register').send({
      name: 'Project Owner',
      email: OWNER_EMAIL,
      password: PASSWORD,
      role: 'Lead',
    })
    ownerToken = ownerRes.body.token
    ownerId = ownerRes.body.user.id

    const outsiderRes = await request(app).post('/api/auth/register').send({
      name: 'Other Developer',
      email: OUTSIDER_EMAIL,
      password: PASSWORD,
      role: 'Developer',
    })
    outsiderToken = outsiderRes.body.token
    outsiderId = outsiderRes.body.user.id
  })

  afterAll(async () => {
    await Project.deleteMany({ ownerId: { $in: [ownerId, outsiderId] } })
    await User.deleteMany({ email: { $in: [OWNER_EMAIL, OUTSIDER_EMAIL] } })
    await disconnectDB()
  })

  it('blocks unauthenticated access to /api/projects (401)', async () => {
    const res = await request(app).get('/api/projects')
    expect(res.status).toBe(401)
  })

  it('rejects invalid project payloads (400)', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'X',
        key: 'too-long-key!',
        targetDate: '12/31/2026',
      })
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('Validation failed')
  })

  it('creates a project with normalized key and owner in memberIds (201)', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'DevTrack Core API',
        key: 'dt1',
        description: 'Express + MongoDB API server',
        targetDate: '2026-12-31',
      })
    expect(res.status).toBe(201)
    expect(res.body.project).toMatchObject({
      name: 'DevTrack Core API',
      key: 'DT1',
      status: 'Active',
      ownerId,
      memberIds: [ownerId],
    })
    projectId = res.body.project.id
  })

  it('scopes GET /api/projects strictly to owners and members', async () => {
    const ownerRes = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
    expect(ownerRes.status).toBe(200)
    expect(ownerRes.body.projects.some((p) => p.id === projectId)).toBe(true)

    const outsiderRes = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${outsiderToken}`)
    expect(outsiderRes.status).toBe(200)
    expect(outsiderRes.body.projects.some((p) => p.id === projectId)).toBe(false)
  })

  it('denies non-member read and update requests (403)', async () => {
    const readRes = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${outsiderToken}`)
    expect(readRes.status).toBe(403)

    const updateRes = await request(app)
      .put(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .send({ status: 'On Hold' })
    expect(updateRes.status).toBe(403)
  })

  it('updates project details for authorized member (200)', async () => {
    const res = await request(app)
      .put(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'On Hold', description: 'Updated scope' })
    expect(res.status).toBe(200)
    expect(res.body.project.status).toBe('On Hold')
    expect(res.body.project.description).toBe('Updated scope')
  })

  it('adds a member so they gain read access, but blocks non-owner delete (403)', async () => {
    const addRes = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ userId: outsiderId })
    expect(addRes.status).toBe(200)
    expect(addRes.body.project.memberIds).toContain(outsiderId)

    const memberRead = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${outsiderToken}`)
    expect(memberRead.status).toBe(200)

    const memberDelete = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${outsiderToken}`)
    expect(memberDelete.status).toBe(403)
  })

  it('prevents removing the project owner (400) and removes regular member (200)', async () => {
    const removeOwner = await request(app)
      .delete(`/api/projects/${projectId}/members/${ownerId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
    expect(removeOwner.status).toBe(400)

    const removeMember = await request(app)
      .delete(`/api/projects/${projectId}/members/${outsiderId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
    expect(removeMember.status).toBe(200)
    expect(removeMember.body.project.memberIds).not.toContain(outsiderId)
  })

  it('allows owner to delete project (200) and returns 404 afterward', async () => {
    const delRes = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
    expect(delRes.status).toBe(200)

    const afterRes = await request(app)
      .get(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
    expect(afterRes.status).toBe(404)
  })
})
