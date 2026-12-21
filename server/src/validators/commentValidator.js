import { z } from 'zod'

export const createCommentSchema = z.object({
  text: z
    .string({ error: 'Comment text is required' })
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(2000, 'Comment cannot exceed 2000 characters'),
})
