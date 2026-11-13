import jwt from 'jsonwebtoken';
import User from '../models/User.js';

function toSafeUser(user) {
  return {
    id: user._id,
    email: user.email,
    role: user.role,
    author: user.author,
  };
}

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN },
  );
}

export async function login(req, res) {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required',
    });
  }

  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password',
    });
  }

  return res.json({
    success: true,
    message: 'Login successful',
    data: {
      token: signToken(user),
      user: toSafeUser(user),
    },
  });
}

export function me(req, res) {
  return res.json({
    success: true,
    data: {
      user: toSafeUser(req.user),
    },
  });
}
