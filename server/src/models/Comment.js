import mongoose from 'mongoose'

const commentSchema = new mongoose.Schema(
  {
    issueId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Issue',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      minlength: [1, 'Comment cannot be empty'],
      maxlength: [2000, 'Comment cannot exceed 2000 characters'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id)
        ret.issueId = String(ret.issueId)
        ret.userId = String(ret.userId)
        delete ret._id
        delete ret.__v
        delete ret.updatedAt
        return ret
      },
    },
  }
)

commentSchema.index({ issueId: 1, createdAt: 1 })

const Comment = mongoose.model('Comment', commentSchema)

export default Comment
