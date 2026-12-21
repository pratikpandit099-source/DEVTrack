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
const OWNER_EMAIL = `dash-owner-${RUN_ID}@devtrack.test`
const OUTSIDER_EMAIL = `dash-outsider-${RUN_ID}@devtrack.test`
const PASSWORD = 'Password123!'

let ownerToken = ''
let ownerId = ''
let outsiderToken = ''
let projectId = ''

describe('Module 7 — Dashboard & Analytics API', () => {
  beforeAll(async () => {
    await connectDB()

    const ownerRes = await request(app).post('/api/auth/register').send({
      name: 'Dash Owner',
      email: OWNER_EMAIL,
      password: PASSWORD,
      role: 'Lead',
    })
    ownerToken = ownerRes.body.token
    ownerId = ownerRes.body.user.id

    const outsiderRes = await request(app).post('/api/auth/register').send({
      name: 'Dash Outsider',
      email: OUTSIDER_EMAIL,
      password: PASSWORD,
      role: 'Developer',
    })
    outsiderToken = outsiderRes.body.token

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Analytics Core',
        key: `DB${String(RUN_ID).slice(-3)}`,
        targetDate: '2026-12-31',
      })
    projectId = projRes.body.project.id

    // 1 overdue escalated bug
    await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Critical DB timeout',
        projectId,
        type: 'Bug',
        severity: 'Critical',
        priority: 'Low',
        status: 'In Progress',
        assigneeId: ownerId,
        dueDate: '2020-01-01',
      })

    // 1 completed task
    await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Configure health endpoint',
        projectId,
        type: 'Task',
        severity: 'Low',
        priority: 'Low',
        status: 'Done',
        assigneeId: ownerId,
        dueDate: '2030-01-01',
      })
  })

  afterAll(async () => {
    const issues = await Issue.find({ projectId }).select('_id')
    const ids = issues.map((i) => i._id)
    await Activity.deleteMany({ issueId: { $in: ids } })
    await Issue.deleteMany({ projectId })
    await Project.deleteMany({ ownerId })
    await User.deleteMany({ email: { $in: [OWNER_EMAIL, OUTSIDER_EMAIL] } })
    await disconnectDB()
  })

  it('blocks unauthenticated dashboard requests (401)', async () => {
    const statsRes = await request(app).get('/api/dashboard/stats')
    expect(statsRes.status).toBe(401)
    const recentRes = await request(app).get('/api/dashboard/recent-issues')
    expect(recentRes.status).toBe(401)
  })

  it('computes accurate stats, breakdown, escalations, health, and workload (200)', async () => {
    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${ownerToken}`)

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({
      totalProjects: 1,
      activeProjects: 1,
      totalIssues: 2,
      openIssues: 1,
      doneIssues: 1,
      overdueIssues: 1,
      completionRate: 50,
    })
    expect(res.body.statusBreakdown).toEqual({
      Todo: 0,
      'In Progress': 1,
      'In Review': 0,
      Done: 1,
    })
    expect(res.body.escalations).toHaveLength(1)
    expect(res.body.escalations[0].priorityEvaluation.suggestedPriority).toBe('Critical')
    expect(res.body.workload[0]).toMatchObject({
      openCount: 1,
      overdueCount: 1,
    })
    expect(res.body.projectHealth[0].health).toBe('Needs Attention')
  })

  it('returns empty scoped stats for an outsider user (200)', async () => {
    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${outsiderToken}`)

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({
      totalProjects: 0,
      totalIssues: 0,
      openIssues: 0,
      doneIssues: 0,
      completionRate: 0,
    })
    expect(res.body.escalations).toEqual([])
  })

  it('returns recent issues respecting limit query param (200)', async () => {
    const res = await request(app)
      .get('/api/dashboard/recent-issues?limit=1')
      .set('Authorization', `Bearer ${ownerToken}`)

    expect(res.status).toBe(200)
    expect(res.body.issues).toHaveLength(1)
    expect(res.body.issues[0].priorityEvaluation).toBeDefined()
  })
})
