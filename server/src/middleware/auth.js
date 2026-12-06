
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const defaultPrisma = require('../config/prisma');
const { AppError, asyncHandler } = require('../utils/errors');

function getPrisma(req) {
  return req.app.get('prisma') || defaultPrisma;
}

const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError(401, 'Authentication required: missing Bearer token');
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    throw new AppError(401, 'Authentication required: empty token');
  }

  let payload;

  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    throw new AppError(401, 'Invalid or expired authentication token');
  }

  const prisma = getPrisma(req);

  const user = await prisma.user.findUnique({
    where: {
      id: payload.userId || payload.id,
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new AppError(401, 'Authenticated user no longer exists');
  }

  req.user = user;

  next();
});

function requireWorkspaceMember(paramKey = 'id') {
  return asyncHandler(async (req, res, next) => {
    const workspaceId = req.params[paramKey] || req.body?.workspaceId;

    if (!workspaceId) {
      throw new AppError(400, 'Workspace ID is required');
    }

    const prisma = getPrisma(req);

    const workspace = await prisma.workspace.findUnique({
      where: {
        id: workspaceId,
      },
      select: {
        id: true,
        name: true,
        ownerId: true,
      },
    });

    if (!workspace) {
      throw new AppError(404, 'Workspace not found');
    }

    const membership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: req.user.id,
        },
      },
    });

    if (!membership) {
      throw new AppError(
        403,
        'Forbidden: you do not belong to this workspace'
      );
    }

    req.workspace = workspace;
    req.membership = membership;

    next();
  });
}

function requireWorkspaceAdmin(req, res, next) {
  if (!req.membership || req.membership.role !== 'Admin') {
    return next(
      new AppError(403, 'Forbidden: Admin role required for this action')
    );
  }

  next();
}

module.exports = {
  getPrisma,
  authenticate,
  requireWorkspaceMember,
  requireWorkspaceAdmin,
};
