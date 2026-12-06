
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');

const env = require('../config/env');
const { authenticate, getPrisma } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../utils/errors');

const router = express.Router();

// Validation schemas
const registerSchema = z.object({
  email: z.string().trim().email('Valid email is required').transform((v) => v.toLowerCase()),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().trim().max(100).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').transform((v) => v.toLowerCase()),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  name: z.string()
    .trim()
    .min(1, 'Name cannot be empty')
    .max(100, 'Name cannot exceed 100 characters'),
});

// Generate JWT
function signToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

// Register
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new AppError(
        400,
        parsed.error.errors[0]?.message || 'Invalid registration payload'
      );
    }

    const { email, password, name } = parsed.data;

    const prisma = getPrisma(req);

    const existing = await prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      throw new AppError(409, 'An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const displayName = name || email.split('@')[0];

    // Public registrations always receive Member role
    const user = await prisma.user.create({
      data: {
        email,
        name: displayName,
        passwordHash,
        role: 'Member',
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    const token = signToken(user);

    res.status(201).json({
      token,
      user,
    });
  })
);

// Login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(401).json({
        message: 'Invalid email or password',
      });
    }

    const { email, password } = parsed.data;

    const prisma = getPrisma(req);

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password',
      });
    }

    const isValid = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!isValid) {
      return res.status(401).json({
        message: 'Invalid email or password',
      });
    }

    const token = signToken(user);

    res.status(200).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  })
);

// Get current authenticated user
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    res.status(200).json({
      user: req.user,
    });
  })
);

// Update current authenticated user's profile
router.patch(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const parsed = updateProfileSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new AppError(
        400,
        parsed.error.errors[0]?.message || 'Invalid profile details'
      );
    }

    const prisma = getPrisma(req);

    const updatedUser = await prisma.user.update({
      where: {
        id: req.user.id,
      },
      data: {
        name: parsed.data.name,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    res.status(200).json({
      message: 'Profile updated successfully',
      user: updatedUser,
    });
  })
);

module.exports = router;
