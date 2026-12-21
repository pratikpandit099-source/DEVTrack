import { z } from 'zod'

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid ID')

const isoDateNullable = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must use YYYY-MM-DD format')
  .nullable()

const TYPE_ENUM = z.enum(['Bug', 'Task', 'Improvement'])
const SEVERITY_ENUM = z.enum(['Low', 'Medium', 'High', 'Critical'])
const PRIORITY_ENUM = z.enum(['Low', 'Medium', 'High', 'Critical'])
const STATUS_ENUM = z.enum(['Todo', 'In Progress', 'In Review', 'Done'])

const labelsSchema = z
  .array(z.string().trim().toLowerCase().min(1).max(30))
  .max(8, 'Up to 8 labels allowed')

export const createIssueSchema = z.object({
  title: z
    .string({ error: 'Issue title is required' })
    .trim()
    .min(2, 'Issue title must be at least 2 characters')
    .max(160, 'Issue title cannot exceed 160 characters'),
  description: z
    .string()
    .trim()
    .max(4000, 'Description cannot exceed 4000 characters')
    .optional()
    .default(''),
  projectId: objectIdSchema,
  assigneeId: objectIdSchema.nullable().optional().default(null),
  type: TYPE_ENUM.optional().default('Task'),
  severity: SEVERITY_ENUM.optional().default('Medium'),
  priority: PRIORITY_ENUM.optional().default('Medium'),
  status: STATUS_ENUM.optional().default('Todo'),
  labels: labelsSchema.optional().default([]),
  dueDate: isoDateNullable.optional().default(null),
})

export const updateIssueSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Issue title must be at least 2 characters')
      .max(160, 'Issue title cannot exceed 160 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(4000, 'Description cannot exceed 4000 characters')
      .optional(),
    assigneeId: objectIdSchema.nullable().optional(),
    type: TYPE_ENUM.optional(),
    severity: SEVERITY_ENUM.optional(),
    priority: PRIORITY_ENUM.optional(),
    status: STATUS_ENUM.optional(),
    labels: labelsSchema.optional(),
    dueDate: isoDateNullable.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  })
