import 'dotenv/config'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { connectDB, disconnectDB } from '../src/config/db.js'
import Activity from '../src/models/Activity.js'
import Issue from '../src/models/Issue.js'
import Project from '../src/models/Project.js'
import User from '../src/models/User.js'

const RUN_ID = Date.now()
const OWNER_EMAIL = `issue-owner-${RUN_ID}@devtrack.test`
const OUTSIDER_EMAIL = `issue-outsider-${RUN_ID}@devtrack.test`
const PASSWORD = 'Password123!'

let ownerToken = ''
let ownerId = ''
let outsiderToken = ''
let outsiderId = ''
let projectId = ''
let firstIssueId = ''
let secondIssueId = ''

describe('Module 5 — Issue Management & Workflow', () => {
  beforeAll(async () => {
    await connectDB()

    const ownerRes = await request(app).post('/api/auth/register').send({
      name: 'Issue Lead',
      email: OWNER_EMAIL,
      password: PASSWORD,
      role: 'Lead',
    })
    ownerToken = ownerRes.body.token
    ownerId = ownerRes.body.user.id

    const outsiderRes = await request(app).post('/api/auth/register').send({
      name: 'Outside Dev',
      email: OUTSIDER_EMAIL,
      password: PASSWORD,
      role: 'Developer',
    })
    outsiderToken = outsiderRes.body.token
    outsiderId = outsiderRes.body.user.id

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Issue Test Project',
        key: `IT${String(RUN_ID).slice(-3)}`,
        targetDate: '2026-12-31',
      })
    projectId = projRes.body.project.id
  })

  afterAll(async () => {
    const ids = [firstIssueId, secondIssueId].filter(Boolean)
    await Activity.deleteMany({ issueId: { $in: ids } })
    await Issue.deleteMany({ projectId })
    await Project.deleteMany({ ownerId: { $in: [ownerId, outsiderId] } })
    await User.deleteMany({ email: { $in: [OWNER_EMAIL, OUTSIDER_EMAIL] } })
    await disconnectDB()
  })

  it('blocks unauthenticated access to /api/issues (401)', async () => {
    const res = await request(app).get('/api/issues')
    expect(res.status).toBe(401)
  })

  it('rejects invalid issue payloads and enums (400)', async () => {
    const res = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'A',
        projectId,
        status: 'InvalidStatus',
      })
    expect(res.status).toBe(400)
    expect(res.body.message).toBe('Validation failed')
  })

  it('creates an issue with auto-incremented project key and priorityEvaluation (201)', async () => {
    const res = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Login endpoint crashes on empty payload',
        description: 'Returns unhandled TypeError',
        projectId,
        type: 'Bug',
        severity: 'Critical',
        priority: 'Medium',
        dueDate: '2020-01-01', // deliberately overdue
        labels: ['Auth', 'Backend'],
      })

    expect(res.status).toBe(201)
    expect(res.body.issue.key).toMatch(/-101$/)
    expect(res.body.issue.labels).toEqual(['auth', 'backend'])
    // Critical (65) + Overdue (25) + Unassigned bug (5) = 95 -> Critical
    expect(res.body.issue.priorityEvaluation.score).toBe(95)
    expect(res.body.issue.priorityEvaluation.suggestedPriority).toBe('Critical')
    expect(res.body.issue.priorityEvaluation.needsEscalation).toBe(true)
    expect(res.body.issue.priorityEvaluation.isOverdue).toBe(true)

    firstIssueId = res.body.issue.id
  })

  it('auto-increments the next issue key in the same project (-102)', async () => {
    const res = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Refine API documentation table',
        projectId,
        assigneeId: ownerId,
        type: 'Task',
        severity: 'Low',
        priority: 'Low',
        status: 'Todo',
        dueDate: '2030-01-01',
      })
    expect(res.status).toBe(201)
    expect(res.body.issue.key).toMatch(/-102$/)
    expect(res.body.issue.priorityEvaluation.isOverdue).toBe(false)
    secondIssueId = res.body.issue.id
  })

  it('denies non-member create, read, update, and delete requests (403)', async () => {
    const createRes = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${outsiderToken}`)
      .send({ title: 'Sneaky issue', projectId })
    expect(createRes.status).toBe(403)

    const listRes = await request(app)
      .get(`/api/issues?projectId=${projectId}`)
      .set('Authorization', `Bearer ${outsiderToken}`)
    expect(listRes.status).toBe(403)

    const readRes = await request(app)
      .get(`/api/issues/${firstIssueId}`)
      .set('Authorization', `Bearer ${outsiderToken}`)
    expect(readRes.status).toBe(403)

    const updateRes = await request(app)
      .put(`/api/issues/${firstIssueId}`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .send({ status: 'Done' })
    expect(updateRes.status).toBe(403)

    const deleteRes = await request(app)
      .delete(`/api/issues/${firstIssueId}`)
      .set('Authorization', `Bearer ${outsiderToken}`)
    expect(deleteRes.status).toBe(403)
  })

  it('supports filtering by overdue, flagged, unassigned, and search', async () => {
    const overdueRes = await request(app)
      .get(`/api/issues?projectId=${projectId}&overdue=true`)
      .set('Authorization', `Bearer ${ownerToken}`)
    expect(overdueRes.status).toBe(200)
    expect(overdueRes.body.issues.map((i) => i.id)).toEqual([firstIssueId])

    const unassignedRes = await request(app)
      .get(`/api/issues?projectId=${projectId}&assigneeId=unassigned`)
      .set('Authorization', `Bearer ${ownerToken}`)
    expect(unassignedRes.status).toBe(200)
    expect(unassignedRes.body.issues.map((i) => i.id)).toEqual([firstIssueId])

    const flaggedRes = await request(app)
      .get(`/api/issues?projectId=${projectId}&flagged=true`)
      .set('Authorization', `Bearer ${ownerToken}`)
    expect(flaggedRes.status).toBe(200)
    expect(flaggedRes.body.issues.map((i) => i.id)).toEqual([firstIssueId])

    const searchRes = await request(app)
      .get(`/api/issues?projectId=${projectId}&search=documentation`)
      .set('Authorization', `Bearer ${ownerToken}`)
    expect(searchRes.status).toBe(200)
    expect(searchRes.body.issues.map((i) => i.id)).toEqual([secondIssueId])
  })

  it('updates workflow status & priority and logs activity entries (200)', async () => {
    const res = await request(app)
      .put(`/api/issues/${firstIssueId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'In Progress', priority: 'Critical' })

    expect(res.status).toBe(200)
    expect(res.body.issue.status).toBe('In Progress')
    expect(res.body.issue.priority).toBe('Critical')
    expect(res.body.issue.priorityEvaluation.needsEscalation).toBe(false)
    expect(res.body.activities.some((a) => a.action.includes('In Progress'))).toBe(true)
    expect(res.body.activities.some((a) => a.action.includes('Critical'))).toBe(true)
  })

  it('deletes an issue and its activities (200)', async () => {
    const delRes = await request(app)
      .delete(`/api/issues/${secondIssueId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
    expect(delRes.status).toBe(200)

    const remainingActivities = await Activity.countDocuments({ issueId: secondIssueId })
    expect(remainingActivities).toBe(0)
  })

  it('cascades issue deletion when owning project is deleted', async () => {
    const delProj = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
    expect(delProj.status).toBe(200)

    const remainingIssues = await Issue.countDocuments({ projectId })
    expect(remainingIssues).toBe(0)
  })
})
