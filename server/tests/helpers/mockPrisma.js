const crypto = require('crypto');

/**
 * Lightweight in-memory Prisma mock supporting transactional isolation
 * for integration testing Express + Socket.io without requiring a live Postgres daemon.
 */
function createInMemoryPrisma() {
  const db = {
    users: [],
    workspaces: [],
    workspaceMembers: [],
    tasks: [],
    subtasks: [],
    comments: [],
  };

  let txLock = Promise.resolve();

  const matchesWhere = (row, where = {}) => {
    return Object.entries(where).every(([k, v]) => {
      if (v && typeof v === 'object' && 'in' in v) {
        return v.in.includes(row[k]);
      }
      return row[k] === v;
    });
  };

  const enrichTask = (task) => {
    if (!task) return null;
    const assignee = task.assigneeId
      ? db.users.find((u) => u.id === task.assigneeId) || null
      : null;
    const creator = task.creatorId
      ? db.users.find((u) => u.id === task.creatorId) || null
      : null;
    const subtasks = db.subtasks
      .filter((s) => s.taskId === task.id)
      .sort((a, b) => a.order - b.order);
    const comments = db.comments
      .filter((c) => c.taskId === task.id)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .map((c) => {
        const u = db.users.find((usr) => usr.id === c.userId);
        return {
          ...c,
          user: u ? { id: u.id, name: u.name, email: u.email } : null,
        };
      });

    return {
      ...task,
      assignee: assignee
        ? { id: assignee.id, name: assignee.name, email: assignee.email, role: assignee.role }
        : null,
      creator: creator ? { id: creator.id, name: creator.name, email: creator.email } : null,
      subtasks,
      comments,
    };
  };

  const client = {
    user: {
      findUnique: async ({ where }) => {
        if (where.id) return db.users.find((u) => u.id === where.id) || null;
        if (where.email) return db.users.find((u) => u.email === where.email) || null;
        return null;
      },
      create: async ({ data }) => {
        const now = new Date();
        const user = {
          id: crypto.randomUUID(),
          email: data.email,
          name: data.name || '',
          passwordHash: data.passwordHash,
          role: data.role || 'Member',
          createdAt: now,
          updatedAt: now,
        };
        db.users.push(user);
        return { ...user };
      },
    },
    workspace: {
      findUnique: async ({ where, include }) => {
        const ws = db.workspaces.find((w) => w.id === where.id);
        if (!ws) return null;
        if (!include) return { ...ws };
        const owner = db.users.find((u) => u.id === ws.ownerId);
        const members = db.workspaceMembers
          .filter((m) => m.workspaceId === ws.id)
          .map((m) => ({
            ...m,
            user: db.users.find((u) => u.id === m.userId),
          }));
        return {
          ...ws,
          owner: owner ? { id: owner.id, name: owner.name, email: owner.email } : null,
          members,
          _count: { tasks: db.tasks.filter((t) => t.workspaceId === ws.id).length },
        };
      },
      create: async ({ data }) => {
        const now = new Date();
        const ws = {
          id: crypto.randomUUID(),
          name: data.name,
          description: data.description || '',
          ownerId: data.ownerId,
          createdAt: now,
          updatedAt: now,
        };
        db.workspaces.push(ws);
        return { ...ws };
      },
      update: async ({ where, data }) => {
        const ws = db.workspaces.find((w) => w.id === where.id);
        Object.assign(ws, data, { updatedAt: new Date() });
        return { ...ws };
      },
      delete: async ({ where }) => {
        db.workspaces = db.workspaces.filter((w) => w.id !== where.id);
        db.workspaceMembers = db.workspaceMembers.filter((m) => m.workspaceId !== where.id);
        db.tasks = db.tasks.filter((t) => t.workspaceId !== where.id);
        return { id: where.id };
      },
    },
    workspaceMember: {
      findUnique: async ({ where }) => {
        if (where.workspaceId_userId) {
          const { workspaceId, userId } = where.workspaceId_userId;
          return (
            db.workspaceMembers.find(
              (m) => m.workspaceId === workspaceId && m.userId === userId
            ) || null
          );
        }
        return null;
      },
      findMany: async ({ where }) => {
        return db.workspaceMembers
          .filter((m) => matchesWhere(m, where))
          .map((m) => {
            const ws = db.workspaces.find((w) => w.id === m.workspaceId);
            const members = db.workspaceMembers
              .filter((mm) => mm.workspaceId === m.workspaceId)
              .map((mm) => ({
                ...mm,
                user: db.users.find((u) => u.id === mm.userId),
              }));
            return {
              ...m,
              workspace: {
                ...ws,
                members,
                _count: { tasks: db.tasks.filter((t) => t.workspaceId === ws.id).length },
              },
            };
          });
      },
      create: async ({ data }) => {
        const member = {
          id: crypto.randomUUID(),
          workspaceId: data.workspaceId,
          userId: data.userId,
          role: data.role || 'Member',
          joinedAt: new Date(),
        };
        db.workspaceMembers.push(member);
        const user = db.users.find((u) => u.id === member.userId);
        return { ...member, user };
      },
      update: async ({ where, data }) => {
        const { workspaceId, userId } = where.workspaceId_userId;
        const m = db.workspaceMembers.find(
          (mm) => mm.workspaceId === workspaceId && mm.userId === userId
        );
        Object.assign(m, data);
        const user = db.users.find((u) => u.id === m.userId);
        return { ...m, user };
      },
      delete: async ({ where }) => {
        const { workspaceId, userId } = where.workspaceId_userId;
        db.workspaceMembers = db.workspaceMembers.filter(
          (m) => !(m.workspaceId === workspaceId && m.userId === userId)
        );
        return { workspaceId, userId };
      },
    },
    task: {
      findUnique: async ({ where, include }) => {
        const t = db.tasks.find((item) => item.id === where.id);
        if (!t) return null;
        return include ? enrichTask(t) : { ...t };
      },
      findMany: async ({ where = {}, orderBy, include }) => {
        let rows = db.tasks.filter((t) => matchesWhere(t, where));
        if (orderBy) {
          rows = [...rows].sort((a, b) => a.order - b.order);
        }
        return rows.map((r) => (include ? enrichTask(r) : { ...r }));
      },
      create: async ({ data, include }) => {
        const now = new Date();
        const task = {
          id: crypto.randomUUID(),
          title: data.title,
          description: data.description || '',
          status: data.status || 'Pending',
          priority: data.priority || 'Medium',
          dueDate: data.dueDate || null,
          order: data.order ?? 0,
          workspaceId: data.workspaceId,
          assigneeId: data.assigneeId || null,
          creatorId: data.creatorId || null,
          completedAt: data.completedAt || null,
          createdAt: now,
          updatedAt: now,
        };
        db.tasks.push(task);
        return include ? enrichTask(task) : { ...task };
      },
      update: async ({ where, data, include }) => {
        const t = db.tasks.find((item) => item.id === where.id);
        if (!t) throw Object.assign(new Error('Not found'), { code: 'P2025' });
        Object.assign(t, data, { updatedAt: new Date() });
        return include ? enrichTask(t) : { ...t };
      },
      delete: async ({ where }) => {
        db.tasks = db.tasks.filter((t) => t.id !== where.id);
        db.subtasks = db.subtasks.filter((s) => s.taskId !== where.id);
        db.comments = db.comments.filter((c) => c.taskId !== where.id);
        return { id: where.id };
      },
    },
    subtask: {
      count: async ({ where }) => db.subtasks.filter((s) => matchesWhere(s, where)).length,
      findFirst: async ({ where }) =>
        db.subtasks.find((s) => matchesWhere(s, where)) || null,
      create: async ({ data }) => {
        const now = new Date();
        const sub = {
          id: crypto.randomUUID(),
          title: data.title,
          isCompleted: Boolean(data.isCompleted),
          order: data.order ?? 0,
          taskId: data.taskId,
          createdAt: now,
          updatedAt: now,
        };
        db.subtasks.push(sub);
        return { ...sub };
      },
      update: async ({ where, data }) => {
        const sub = db.subtasks.find((s) => s.id === where.id);
        Object.assign(sub, data, { updatedAt: new Date() });
        return { ...sub };
      },
      delete: async ({ where }) => {
        db.subtasks = db.subtasks.filter((s) => s.id !== where.id);
        return { id: where.id };
      },
    },
    comment: {
      findFirst: async ({ where }) =>
        db.comments.find((c) => matchesWhere(c, where)) || null,
      create: async ({ data }) => {
        const now = new Date();
        const comment = {
          id: crypto.randomUUID(),
          content: data.content,
          userId: data.userId,
          taskId: data.taskId,
          createdAt: now,
          updatedAt: now,
        };
        db.comments.push(comment);
        const user = db.users.find((u) => u.id === comment.userId);
        return {
          ...comment,
          user: user ? { id: user.id, name: user.name, email: user.email } : null,
        };
      },
      delete: async ({ where }) => {
        db.comments = db.comments.filter((c) => c.id !== where.id);
        return { id: where.id };
      },
    },
    $transaction: async (fn) => {
      // Serialize concurrent transactions just like PostgreSQL Serializable isolation
      const run = txLock.then(() => fn(client));
      txLock = run.catch(() => {});
      return run;
    },
  };

  return { client, db };
}

module.exports = { createInMemoryPrisma };
