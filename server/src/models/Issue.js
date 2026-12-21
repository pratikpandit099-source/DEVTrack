import mongoose from 'mongoose'

const issueSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      minlength: [2, 'Issue title must be at least 2 characters'],
      maxlength: [160, 'Issue title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [4000, 'Description cannot exceed 4000 characters'],
      default: '',
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    creatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assigneeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    type: {
      type: String,
      enum: ['Bug', 'Task', 'Improvement'],
      default: 'Task',
    },
    severity: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['Todo', 'In Progress', 'In Review', 'Done'],
      default: 'Todo',
    },
    labels: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],
    dueDate: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id)
        ret.projectId = String(ret.projectId)
        ret.creatorId = String(ret.creatorId)
        ret.assigneeId = ret.assigneeId ? String(ret.assigneeId) : null
        ret.labels = Array.isArray(ret.labels) ? ret.labels : []
        delete ret._id
        delete ret.__v
        return ret
      },
    },
  }
)

issueSchema.index({ projectId: 1, status: 1 })
issueSchema.index({ assigneeId: 1, dueDate: 1 })
issueSchema.index({ projectId: 1, updatedAt: -1 })

const Issue = mongoose.model('Issue', issueSchema)

export default Issue
