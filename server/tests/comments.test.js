import 'dotenv/config'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { connectDB, disconnectDB } from '../src/config/db.js'
import Activity from '../src/models/Activity.js'
import Comment from '../src/models/Comment.js'
import Issue from '../src/models/Issue.js'
import Project from '../src/models/Project.js'
import User from '../src/models/User.js'

const RUN_ID = Date.now()
const OWNER_EMAIL = `cmt-owner-${RUN_ID}@devtrack.test`
const MEMBER_EMAIL = `cmt-member-${RUN_ID}@devtrack.test`
const OUTSIDER_EMAIL = `cmt-outsider-${RUN_ID}@devtrack.test`
const PASSWORD = 'Password123!'

let ownerToken = ''
let ownerId = ''
let memberToken = ''
let memberId = ''
let outsiderToken = ''
let outsiderId = ''
let projectId = ''
let issueId = ''
let commentId = ''

describe('Module 6 — Issue Comments & Authorization', () => {
  beforeAll(async () => {
    await connectDB()

    const ownerRes = await request(app).post('/api/auth/register').send({
      name: 'Comment Owner',
      email: OWNER_EMAIL,
      password: PASSWORD,
      role: 'Lead',
    })
    ownerToken = ownerRes.body.token
    ownerId = ownerRes.body.user.id

    const memberRes = await request(app).post('/api/auth/register').send({
      name: 'Comment Member',
      email: MEMBER_EMAIL,
      password: PASSWORD,
      role: 'Developer',
    })
    memberToken = memberRes.body.token
    memberId = memberRes.body.user.id

    const outsiderRes = await request(app).post('/api/auth/register').send({
      name: 'Comment Outsider',
      email: OUTSIDER_EMAIL,
      password: PASSWORD,
      role: 'Reviewer',
    })
    outsiderToken = outsiderRes.body.token
    outsiderId = outsiderRes.body.user.id

    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Comments Test Project',
        key: `CM${String(RUN_ID).slice(-3)}`,
        targetDate: '2026-12-31',
        memberIds: [memberId],
      })
    projectId = projRes.body.project.id

    const issueRes = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Webhook retries duplicate charges',
        projectId,
        type: 'Bug',
        severity: 'High',
      })
    issueId = issueRes.body.issue.id
  })

  afterAll(async () => {
    await Comment.deleteMany({ issueId })
    await Activity.deleteMany({ issueId })
    await Issue.deleteMany({ projectId })
    await Project.deleteMany({ ownerId: { $in: [ownerId, memberId, outsiderId] } })
    await User.deleteMany({ email: { $in: [OWNER_EMAIL, MEMBER_EMAIL, OUTSIDER_EMAIL] } })
    await disconnectDB()
  })

  it('blocks unauthenticated requests (401)', async () => {
    const res = await request(app).get(`/api/issues/${issueId}/comments`)
    expect(res.status).toBe(401)
  })

  it('rejects empty comments (400)', async () => {
    const res = await request(app)
      .post(`/api/issues/${issueId}/comments`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ text: '   ' })
    expect(res.status).toBe(400)
  })

  it('blocks non-member from listing or posting comments (403)', async () => {
    const listRes = await request(app)
      .get(`/api/issues/${issueId}/comments`)
      .set('Authorization', `Bearer ${outsiderToken}`)
    expect(listRes.status).toBe(403)

    const postRes = await request(app)
      .post(`/api/issues/${issueId}/comments`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .send({ text: 'Should be blocked' })
    expect(postRes.status).toBe(403)
  })

  it('allows project owner and member to post and list comments (201/200)', async () => {
    const post1 = await request(app)
      .post(`/api/issues/${issueId}/comments`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ text: 'Reproduced on staging with 10 concurrent retries.' })
    expect(post1.status).toBe(201)
    expect(post1.body.comment.userId).toBe(ownerId)
    commentId = post1.body.comment.id

    const post2 = await request(app)
      .post(`/api/issues/${issueId}/comments`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ text: 'Adding unique index lock now.' })
    expect(post2.status).toBe(201)

    const listRes = await request(app)
      .get(`/api/issues/${issueId}/comments`)
      .set('Authorization', `Bearer ${memberToken}`)
    expect(listRes.status).toBe(200)
    expect(listRes.body.comments).toHaveLength(2)
  })

  it('blocks non-author member from deleting owner comment (403), then allows author delete (200)', async () => {
    const blocked = await request(app)
      .delete(`/api/issues/${issueId}/comments/${commentId}`)
      .set('Authorization', `Bearer ${memberToken}`)
    expect(blocked.status).toBe(403)

    const deleted = await request(app)
      .delete(`/api/issues/${issueId}/comments/${commentId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
    expect(deleted.status).toBe(200)
  })

  it('cascades comment deletion when parent issue is deleted', async () => {
    const delIssue = await request(app)
      .delete(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
    expect(delIssue.status).toBe(200)

    const remaining = await Comment.countDocuments({ issueId })
    expect(remaining).toBe(0)
  })
})
