import mongoose from 'mongoose'

const activitySchema = new mongoose.Schema(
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
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 280,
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

const Activity = mongoose.model('Activity', activitySchema)

export default Activity
