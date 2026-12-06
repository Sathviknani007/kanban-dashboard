const express = require('express');
const { z } = require('zod');
const {
  authenticate,
  requireWorkspaceMember,
  requireWorkspaceAdmin,
  getPrisma,
} = require('../middleware/auth');
const { AppError, asyncHandler } = require('../utils/errors');
const {
  normalizeStatus,
  normalizePriority,
  normalizeRole,
  sanitizeRichText,
} = require('../utils/normalize');
const { TASK_INCLUDE, runSerializableTransaction } = require('../services/taskOrderService');
const { computeWorkspaceAnalytics } = require('../services/analyticsService');
const { emitWorkspaceEvent } = require('../socket');

const router = express.Router();

router.use(authenticate);

const workspaceSchema = z.object({
  name: z.string().trim().min(1, 'Workspace name is required').max(120),
  description: z.string().trim().max(500).optional(),
});

const inviteSchema = z.object({
  email: z.string().email('Valid user email is required').transform((v) => v.trim().toLowerCase()),
  role: z.string().optional(),
});

const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(200),
  description: z.string().optional().default(''),
  status: z.string().optional(),
  priority: z.string().optional(),
  dueDate: z.string().datetime({ offset: true }).nullable().optional().or(z.string().nullable().optional()),
  assigneeId: z.string().uuid().nullable().optional(),
  order: z.number().int().min(0).optional(),
});

// List workspaces for current user
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const prisma = getPrisma(req);
    const memberships = await prisma.workspaceMember.findMany({
      where: { userId: req.user.id },
      include: {
        workspace: {
          include: {
            owner: { select: { id: true, name: true, email: true } },
            members: {
              include: {
                user: { select: { id: true, name: true, email: true, role: true } },
              },
              orderBy: { joinedAt: 'asc' },
            },
            _count: { select: { tasks: true } },
          },
        },
      },
      orderBy: { joinedAt: 'asc' },
    });

    const workspaces = memberships.map((m) => ({
      ...m.workspace,
      myRole: m.role,
    }));

    res.status(200).json(workspaces);
  })
);

// Create workspace (creator becomes Admin)
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const parsed = workspaceSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, parsed.error.errors[0]?.message || 'Invalid workspace payload');
    }

    const prisma = getPrisma(req);
    const { name, description = '' } = parsed.data;

    const workspace = await prisma.$transaction(async (tx) => {
      const created = await tx.workspace.create({
        data: {
          name,
          description,
          ownerId: req.user.id,
        },
      });

      await tx.workspaceMember.create({
        data: {
          workspaceId: created.id,
          userId: req.user.id,
          role: 'Admin',
        },
      });

      return tx.workspace.findUnique({
        where: { id: created.id },
        include: {
          owner: { select: { id: true, name: true, email: true } },
          members: {
            include: {
              user: { select: { id: true, name: true, email: true, role: true } },
            },
          },
          _count: { select: { tasks: true } },
        },
      });
    });

    res.status(201).json({ ...workspace, myRole: 'Admin' });
  })
);

// Get workspace details
router.get(
  '/:id',
  requireWorkspaceMember('id'),
  asyncHandler(async (req, res) => {
    const prisma = getPrisma(req);
    const workspace = await prisma.workspace.findUnique({
      where: { id: req.params.id },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, role: true } },
          },
          orderBy: { joinedAt: 'asc' },
        },
      },
    });

    res.status(200).json({ ...workspace, myRole: req.membership.role });
  })
);

// Update workspace (Admin only)
router.patch(
  '/:id',
  requireWorkspaceMember('id'),
  requireWorkspaceAdmin,
  asyncHandler(async (req, res) => {
    const parsed = workspaceSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, parsed.error.errors[0]?.message || 'Invalid workspace update');
    }

    const prisma = getPrisma(req);
    const updated = await prisma.workspace.update({
      where: { id: req.params.id },
      data: parsed.data,
    });

    res.status(200).json(updated);
  })
);

// Delete workspace (Admin only)
router.delete(
  '/:id',
  requireWorkspaceMember('id'),
  requireWorkspaceAdmin,
  asyncHandler(async (req, res) => {
    const prisma = getPrisma(req);
    await prisma.workspace.delete({ where: { id: req.params.id } });
    res.status(200).json({ deleted: true, id: req.params.id });
  })
);

// Invite user to workspace (Admin only)
const handleInvite = asyncHandler(async (req, res) => {
  const parsed = inviteSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(400, parsed.error.errors[0]?.message || 'Invalid invite payload');
  }

  const { email, role } = parsed.data;
  const targetRole = role ? normalizeRole(role) : 'Member';
  if (role && !targetRole) {
    throw new AppError(400, 'Role must be Admin or Member');
  }

  const prisma = getPrisma(req);
  const invitedUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true, role: true },
  });

  if (!invitedUser) {
    throw new AppError(404, `No registered user found with email ${email}`);
  }

  const existingMember = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId: req.params.id,
        userId: invitedUser.id,
      },
    },
  });

  if (existingMember) {
    throw new AppError(409, 'User is already a member of this workspace');
  }

  const member = await prisma.workspaceMember.create({
    data: {
      workspaceId: req.params.id,
      userId: invitedUser.id,
      role: targetRole,
    },
    include: {
      user: { select: { id: true, name: true, email: true, role: true } },
    },
  });

  res.status(201).json(member);
});

router.post('/:id/invite', requireWorkspaceMember('id'), requireWorkspaceAdmin, handleInvite);
router.post('/:id/members', requireWorkspaceMember('id'), requireWorkspaceAdmin, handleInvite);

// Update member role (Admin only)
router.patch(
  '/:id/members/:userId',
  requireWorkspaceMember('id'),
  requireWorkspaceAdmin,
  asyncHandler(async (req, res) => {
    const targetRole = normalizeRole(req.body?.role);
    if (!targetRole) {
      throw new AppError(400, 'Role must be Admin or Member');
    }

    if (req.params.userId === req.workspace.ownerId && targetRole !== 'Admin') {
      throw new AppError(400, 'Cannot demote the workspace owner');
    }

    const prisma = getPrisma(req);
    const updated = await prisma.workspaceMember.update({
      where: {
        workspaceId_userId: {
          workspaceId: req.params.id,
          userId: req.params.userId,
        },
      },
      data: { role: targetRole },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    res.status(200).json(updated);
  })
);

// Remove member (Admin only)
router.delete(
  '/:id/members/:userId',
  requireWorkspaceMember('id'),
  requireWorkspaceAdmin,
  asyncHandler(async (req, res) => {
    if (req.params.userId === req.workspace.ownerId) {
      throw new AppError(400, 'Cannot remove the workspace owner');
    }

    const prisma = getPrisma(req);
    await prisma.workspaceMember.delete({
      where: {
        workspaceId_userId: {
          workspaceId: req.params.id,
          userId: req.params.userId,
        },
      },
    });

    res.status(200).json({ deleted: true, userId: req.params.userId });
  })
);

// Get all tasks in workspace
router.get(
  '/:id/tasks',
  requireWorkspaceMember('id'),
  asyncHandler(async (req, res) => {
    const prisma = getPrisma(req);
    const tasks = await prisma.task.findMany({
      where: { workspaceId: req.params.id },
      orderBy: [{ status: 'asc' }, { order: 'asc' }, { createdAt: 'asc' }],
      include: TASK_INCLUDE,
    });

    res.status(200).json(tasks);
  })
);

// Create task in workspace
router.post(
  '/:id/tasks',
  requireWorkspaceMember('id'),
  asyncHandler(async (req, res) => {
    const parsed = createTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, parsed.error.errors[0]?.message || 'Invalid task payload');
    }

    const { title, description, status, priority, dueDate, assigneeId, order } = parsed.data;
    const normalizedStatus = status ? normalizeStatus(status) : 'Pending';
    if (status && !normalizedStatus) {
      throw new AppError(400, 'Invalid task status (expected Pending, Processing, or Done)');
    }

    const normalizedPriority = priority ? normalizePriority(priority) : 'Medium';
    if (priority && !normalizedPriority) {
      throw new AppError(400, 'Invalid priority (expected Low, Medium, High, or Urgent)');
    }

    let parsedDueDate = null;
    if (dueDate) {
      const d = new Date(dueDate);
      if (Number.isNaN(d.getTime())) {
        throw new AppError(400, 'Invalid dueDate format');
      }
      parsedDueDate = d;
    }

    const prisma = getPrisma(req);
    if (assigneeId) {
      const assigneeMember = await prisma.workspaceMember.findUnique({
        where: {
          workspaceId_userId: {
            workspaceId: req.params.id,
            userId: assigneeId,
          },
        },
      });
      if (!assigneeMember) {
        throw new AppError(400, 'Assignee must be a member of the workspace');
      }
    }

    const createdTask = await runSerializableTransaction(prisma, async (tx) => {
      const existingInColumn = await tx.task.findMany({
        where: { workspaceId: req.params.id, status: normalizedStatus },
        orderBy: { order: 'asc' },
        select: { id: true, order: true },
      });

      const nextOrder =
        typeof order === 'number'
          ? Math.max(0, Math.min(order, existingInColumn.length))
          : existingInColumn.length;

      if (nextOrder < existingInColumn.length) {
        for (let i = existingInColumn.length - 1; i >= nextOrder; i -= 1) {
          await tx.task.update({
            where: { id: existingInColumn[i].id },
            data: { order: i + 1 },
          });
        }
      }

      return tx.task.create({
        data: {
          title,
          description: sanitizeRichText(description || ''),
          status: normalizedStatus,
          priority: normalizedPriority,
          dueDate: parsedDueDate,
          order: nextOrder,
          workspaceId: req.params.id,
          assigneeId: assigneeId || null,
          creatorId: req.user.id,
          completedAt: normalizedStatus === 'Done' ? new Date() : null,
        },
        include: TASK_INCLUDE,
      });
    });

    emitWorkspaceEvent(req, req.params.id, 'task_created', createdTask);
    res.status(201).json(createdTask);
  })
);

// Workspace analytics
router.get(
  '/:id/analytics',
  requireWorkspaceMember('id'),
  asyncHandler(async (req, res) => {
    const prisma = getPrisma(req);
    const tasks = await prisma.task.findMany({
      where: { workspaceId: req.params.id },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
      },
    });

    const analytics = computeWorkspaceAnalytics(tasks, new Date());
    res.status(200).json(analytics);
  })
);

module.exports = router;
