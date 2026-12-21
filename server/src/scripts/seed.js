import 'dotenv/config'
import { connectDB, disconnectDB } from '../config/db.js'
import Activity from '../models/Activity.js'
import Comment from '../models/Comment.js'
import Issue from '../models/Issue.js'
import Project from '../models/Project.js'
import User from '../models/User.js'

function dateOffset(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

function daysAgoDate(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d
}

async function seed() {
  await connectDB()

  const existingLead = await User.findOne({ email: 'pratik@devtrack.io' })
  if (existingLead) {
    console.log('[seed] Demo workspace already exists (pratik@devtrack.io). Skipping.')
    await disconnectDB()
    return
  }

  const users = await User.create([
    {
      name: 'Pratik Sharma',
      email: 'pratik@devtrack.io',
      password: 'devtrack123',
      role: 'Lead',
      title: 'Project Lead & Full-Stack',
    },
    {
      name: 'Ananya Verma',
      email: 'ananya@devtrack.io',
      password: 'devtrack123',
      role: 'Developer',
      title: 'Frontend Engineer',
    },
    {
      name: 'Rohan Kulkarni',
      email: 'rohan@devtrack.io',
      password: 'devtrack123',
      role: 'Developer',
      title: 'Backend & API Engineer',
    },
    {
      name: 'Meera Nair',
      email: 'meera@devtrack.io',
      password: 'devtrack123',
      role: 'Reviewer',
      title: 'QA & Systems Reviewer',
    },
  ])

  const [pratik, ananya, rohan, meera] = users

  const projects = await Project.create([
    {
      key: 'DT',
      name: 'DevTrack Core',
      description:
        'Core issue tracking API, JWT authentication middleware, Zod request validation, and rule-based priority scoring service.',
      ownerId: pratik._id,
      memberIds: [pratik._id, ananya._id, rohan._id, meera._id],
      status: 'Active',
      startDate: dateOffset(-34),
      targetDate: dateOffset(21),
    },
    {
      key: 'CG',
      name: 'Checkout Gateway',
      description:
        'Order payment orchestration service with webhook retry queues, idempotency keys, and failure alerting.',
      ownerId: rohan._id,
      memberIds: [pratik._id, rohan._id, meera._id],
      status: 'Active',
      startDate: dateOffset(-26),
      targetDate: dateOffset(10),
    },
    {
      key: 'AUTH',
      name: 'Auth & Access Control',
      description:
        'Role-based project permissions, token lifecycle, password hashing policy, and session audit logs.',
      ownerId: pratik._id,
      memberIds: [pratik._id, rohan._id],
      status: 'Active',
      startDate: dateOffset(-19),
      targetDate: dateOffset(14),
    },
  ])

  const [dt, cg, auth] = projects

  const issueSpecs = [
    {
      key: 'CG-101',
      title: 'Payment API returns 502 on concurrent retry requests',
      description:
        'When two webhook retries hit /api/payments/confirm within 200ms, the idempotency lock misses the duplicate transaction.',
      projectId: cg._id,
      creatorId: meera._id,
      assigneeId: rohan._id,
      type: 'Bug',
      severity: 'High',
      priority: 'High',
      status: 'In Progress',
      labels: ['backend', 'payments'],
      dueDate: dateOffset(-2),
      createdAt: daysAgoDate(5),
    },
    {
      key: 'DT-101',
      title: 'MongoDB Atlas SRV lookup fails under Node v25 local DNS',
      description:
        'Documented non-SRV fallback URI in setup guide so Windows developers can connect reliably.',
      projectId: dt._id,
      creatorId: pratik._id,
      assigneeId: null,
      type: 'Bug',
      severity: 'Critical',
      priority: 'High',
      status: 'Todo',
      labels: ['database', 'infra'],
      dueDate: dateOffset(-1),
      createdAt: daysAgoDate(4),
    },
    {
      key: 'AUTH-101',
      title: 'Expired JWT should return 401 instead of generic 500',
      description:
        'Verified TokenExpiredError branch in errorHandler.js returns HTTP 401 with consistent JSON payload.',
      projectId: auth._id,
      creatorId: rohan._id,
      assigneeId: rohan._id,
      type: 'Bug',
      severity: 'High',
      priority: 'Medium',
      status: 'In Review',
      labels: ['auth', 'security'],
      dueDate: dateOffset(-3),
      createdAt: daysAgoDate(8),
    },
    {
      key: 'DT-102',
      title: 'Connect React dashboard stats to GET /api/dashboard/stats',
      description:
        'Replace seed preview calculations with live MongoDB-backed statistics and handle empty states cleanly.',
      projectId: dt._id,
      creatorId: pratik._id,
      assigneeId: ananya._id,
      type: 'Task',
      severity: 'Medium',
      priority: 'Medium',
      status: 'In Progress',
      labels: ['frontend', 'integration'],
      dueDate: dateOffset(3),
      createdAt: daysAgoDate(2),
    },
    {
      key: 'DT-103',
      title: 'Write Supertest coverage for project authorization checks',
      description:
        'Confirm outsiders receive 403 when reading, modifying, or deleting another team member project.',
      projectId: dt._id,
      creatorId: meera._id,
      assigneeId: meera._id,
      type: 'Task',
      severity: 'High',
      priority: 'High',
      status: 'Done',
      labels: ['testing', 'vitest'],
      dueDate: dateOffset(-2),
      createdAt: daysAgoDate(9),
    },
    {
      key: 'CG-102',
      title: 'Normalize currency rounding in invoice summary',
      description:
        'Standardize tax and discount arithmetic in integer minor units to prevent 0.01 rounding drift.',
      projectId: cg._id,
      creatorId: meera._id,
      assigneeId: meera._id,
      type: 'Bug',
      severity: 'Medium',
      priority: 'Low',
      status: 'Todo',
      labels: ['billing', 'bug'],
      dueDate: dateOffset(5),
      createdAt: daysAgoDate(7),
    },
    {
      key: 'AUTH-102',
      title: 'Hash user passwords with bcrypt cost factor 10',
      description:
        'Ensure pre-save hook only hashes when password is modified so profile edits never double-hash.',
      projectId: auth._id,
      creatorId: pratik._id,
      assigneeId: pratik._id,
      type: 'Task',
      severity: 'High',
      priority: 'High',
      status: 'Done',
      labels: ['security', 'auth'],
      dueDate: dateOffset(-5),
      createdAt: daysAgoDate(12),
    },
  ]

  const createdIssues = []
  for (const spec of issueSpecs) {
    const doc = await Issue.create(spec)
    // Backdate createdAt to demonstrate real aging/stale rules
    await Issue.updateOne(
      { _id: doc._id },
      { $set: { createdAt: spec.createdAt, updatedAt: spec.createdAt } },
      { timestamps: false }
    )
    createdIssues.push(doc)
  }

  await Comment.create([
    {
      issueId: createdIssues[0]._id,
      userId: meera._id,
      text: 'Reproduced twice under staging load test. Second request reads stale lock state before first write commits.',
    },
    {
      issueId: createdIssues[0]._id,
      userId: rohan._id,
      text: 'Switching to atomic unique index upsert on idempotencyKey. Draft fix ready for review.',
    },
    {
      issueId: createdIssues[1]._id,
      userId: pratik._id,
      text: 'Added non-SRV connection instructions so contributors on Windows Node v25 connect cleanly.',
    },
  ])

  await Activity.create([
    {
      issueId: createdIssues[0]._id,
      userId: meera._id,
      action: 'created bug with High severity',
    },
    {
      issueId: createdIssues[0]._id,
      userId: rohan._id,
      action: 'moved status from Todo to In Progress',
    },
    {
      issueId: createdIssues[1]._id,
      userId: pratik._id,
      action: 'reported critical bug',
    },
  ])

  console.log(
    `[seed] Seeded ${users.length} users, ${projects.length} projects, ${createdIssues.length} issues. Demo login: pratik@devtrack.io / devtrack123`
  )
  await disconnectDB()
}

seed().catch(async (err) => {
  console.error('[seed] Failed:', err)
  await disconnectDB()
  process.exit(1)
})
