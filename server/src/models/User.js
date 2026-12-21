import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'

const AVATAR_PALETTE = ['#1e3a5f', '#14532d', '#4c1d3d', '#3f3f46', '#1e40af', '#78350f']

const DEFAULT_TITLES = {
  Lead: 'Project Lead',
  Developer: 'Software Developer',
  Reviewer: 'QA Reviewer',
}

function computeInitials(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => (part[0] ? part[0].toUpperCase() : ''))
    .join('')
}

function pickAvatarColor(seedText) {
  const str = String(seedText || 'devtrack')
  let hash = 0
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length]
}

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [160, 'Email cannot exceed 160 characters'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['Lead', 'Developer', 'Reviewer'],
      default: 'Developer',
    },
    title: {
      type: String,
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
      default: function () {
        return DEFAULT_TITLES[this.role] || 'Software Developer'
      },
    },
    initials: {
      type: String,
      trim: true,
    },
    avatarColor: {
      type: String,
      default: function () {
        return pickAvatarColor(this.email || this.name)
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id)
        delete ret._id
        delete ret.__v
        delete ret.password
        return ret
      },
    },
  }
)

userSchema.pre('save', async function () {
  if (this.isModified('name') || !this.initials) {
    this.initials = computeInitials(this.name)
  }
  if (!this.avatarColor) {
    this.avatarColor = pickAvatarColor(this.email || this.name)
  }
  if (!this.title) {
    this.title = DEFAULT_TITLES[this.role] || 'Software Developer'
  }
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 10)
  }
})

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password)
}

const User = mongoose.model('User', userSchema)

export default User
