import User from '../models/User.js'
import { signToken } from '../utils/jwt.js'

export async function registerUser(req, res, next) {
  try {
    const { name, email, password, role, title } = req.body

    const existing = await User.findOne({ email })
    if (existing) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      })
    }

    const user = await User.create({
      name,
      email,
      password,
      role,
      ...(title ? { title } : {}),
    })

    const token = signToken(user._id)

    return res.status(201).json({
      token,
      user: user.toJSON(),
    })
  } catch (err) {
    return next(err)
  }
}

export async function loginUser(req, res, next) {
  try {
    const { email, password } = req.body

    const user = await User.findOne({ email }).select('+password')
    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      })
    }

    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      })
    }

    const token = signToken(user._id)

    return res.status(200).json({
      token,
      user: user.toJSON(),
    })
  } catch (err) {
    return next(err)
  }
}

export async function getMe(req, res) {
  return res.status(200).json({
    user: req.user.toJSON(),
  })
}

export async function updateMe(req, res, next) {
  try {
    const { name, title, role } = req.body
    if (name !== undefined) req.user.name = name
    if (title !== undefined) req.user.title = title
    if (role !== undefined) req.user.role = role

    await req.user.save()

    return res.status(200).json({
      user: req.user.toJSON(),
    })
  } catch (err) {
    return next(err)
  }
}

export async function listUsers(_req, res, next) {
  try {
    const users = await User.find().sort({ createdAt: 1 })
    return res.status(200).json({
      users: users.map((u) => u.toJSON()),
    })
  } catch (err) {
    return next(err)
  }
}
