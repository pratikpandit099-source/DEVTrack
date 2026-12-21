import mongoose from 'mongoose'

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10)
}

const projectSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: [true, 'Project key is required'],
      trim: true,
      uppercase: true,
      minlength: [2, 'Project key must be at least 2 characters'],
      maxlength: [6, 'Project key cannot exceed 6 characters'],
      match: [/^[A-Z0-9]+$/, 'Project key must be alphanumeric'],
    },
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters'],
      maxlength: [100, 'Project name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    memberIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    status: {
      type: String,
      enum: ['Active', 'On Hold', 'Completed'],
      default: 'Active',
    },
    startDate: {
      type: String,
      default: todayIsoDate,
    },
    targetDate: {
      type: String,
      required: [true, 'Target date is required'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id)
        ret.ownerId = String(ret.ownerId)
        ret.memberIds = Array.isArray(ret.memberIds)
          ? ret.memberIds.map((id) => String(id))
          : []
        delete ret._id
        delete ret.__v
        return ret
      },
    },
  }
)

projectSchema.index({ memberIds: 1, createdAt: -1 })

projectSchema.methods.isOwner = function (userId) {
  return String(this.ownerId) === String(userId)
}

projectSchema.methods.isMember = function (userId) {
  const target = String(userId)
  return (
    String(this.ownerId) === target ||
    this.memberIds.some((id) => String(id) === target)
  )
}

const Project = mongoose.model('Project', projectSchema)

export default Project
