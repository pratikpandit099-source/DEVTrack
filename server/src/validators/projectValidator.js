import { z } from 'zod'

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Must be a valid user ID')

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format')

const PROJECT_STATUS_ENUM = z.enum(['Active', 'On Hold', 'Completed'])

export const createProjectSchema = z.object({
  name: z
    .string({ error: 'Project name is required' })
    .trim()
    .min(2, 'Project name must be at least 2 characters')
    .max(100, 'Project name cannot exceed 100 characters'),
  key: z
    .string({ error: 'Project key is required' })
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => /^[A-Z0-9]{2,6}$/.test(v), {
      message: 'Key must be 2 to 6 uppercase letters or digits',
    }),
  description: z
    .string()
    .trim()
    .max(1000, 'Description cannot exceed 1000 characters')
    .optional()
    .default(''),
  status: PROJECT_STATUS_ENUM.optional().default('Active'),
  startDate: isoDateSchema.optional(),
  targetDate: isoDateSchema,
  memberIds: z.array(objectIdSchema).optional().default([]),
})

export const updateProjectSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Project name must be at least 2 characters')
      .max(100, 'Project name cannot exceed 100 characters')
      .optional(),
    key: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .refine((v) => /^[A-Z0-9]{2,6}$/.test(v), {
        message: 'Key must be 2 to 6 uppercase letters or digits',
      })
      .optional(),
    description: z
      .string()
      .trim()
      .max(1000, 'Description cannot exceed 1000 characters')
      .optional(),
    status: PROJECT_STATUS_ENUM.optional(),
    targetDate: isoDateSchema.optional(),
    memberIds: z.array(objectIdSchema).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  })

export const addMemberSchema = z.object({
  userId: objectIdSchema,
})
