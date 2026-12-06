const bcrypt = require('bcryptjs');
const prisma = require('../src/config/prisma');

async function main() {
  console.log('Seeding Kanban database...');

  const passwordHash = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'alice@kanban.dev' },
    update: {},
    create: {
      email: 'alice@kanban.dev',
      name: 'Alice Chen',
      passwordHash,
      role: 'Admin',
    },
  });

  const member = await prisma.user.upsert({
    where: { email: 'bob@kanban.dev' },
    update: {},
    create: {
      email: 'bob@kanban.dev',
      name: 'Bob Martinez',
      passwordHash,
      role: 'Member',
    },
  });

  const existingWorkspace = await prisma.workspace.findFirst({
    where: { ownerId: admin.id, name: 'Product Engineering' },
  });

  if (existingWorkspace) {
    console.log('Seed workspace already exists, skipping task creation.');
    return;
  }

  const workspace = await prisma.workspace.create({
    data: {
      name: 'Product Engineering',
      description: 'Core platform sprint board and release tracking',
      ownerId: admin.id,
      members: {
        create: [
          { userId: admin.id, role: 'Admin' },
          { userId: member.id, role: 'Member' },
        ],
      },
    },
  });

  const now = Date.now();
  const day = 86400000;

  const t1 = await prisma.task.create({
    data: {
      title: 'Design PostgreSQL & Prisma schema',
      description: '<p>Define models for <strong>Users</strong>, <strong>Workspaces</strong>, <strong>Tasks</strong>, <strong>Subtasks</strong>, and <strong>Comments</strong>.</p>',
      status: 'Done',
      priority: 'High',
      order: 0,
      dueDate: new Date(now - 2 * day),
      completedAt: new Date(now - 2 * day),
      workspaceId: workspace.id,
      assigneeId: admin.id,
      creatorId: admin.id,
      subtasks: {
        create: [
          { title: 'Add User and Workspace relations', isCompleted: true, order: 0 },
          { title: 'Add indexes for column ordering', isCompleted: true, order: 1 },
        ],
      },
    },
  });

  await prisma.task.create({
    data: {
      title: 'Implement JWT authentication & RBAC',
      description: '<p>Add Bearer token middleware and Admin/Member role guards.</p>',
      status: 'Done',
      priority: 'Urgent',
      order: 1,
      dueDate: new Date(now - day),
      completedAt: new Date(now - day),
      workspaceId: workspace.id,
      assigneeId: member.id,
      creatorId: admin.id,
    },
  });

  await prisma.task.create({
    data: {
      title: 'Build real-time Socket.io workspace rooms',
      description: '<p>Broadcast <code>task_created</code>, <code>task_updated</code>, and <code>task_deleted</code> events to active rooms.</p>',
      status: 'Processing',
      priority: 'High',
      order: 0,
      dueDate: new Date(now + 2 * day),
      workspaceId: workspace.id,
      assigneeId: admin.id,
      creatorId: admin.id,
      subtasks: {
        create: [
          { title: 'Authenticate socket handshake with JWT', isCompleted: true, order: 0 },
          { title: 'Handle optimistic Redux updates', isCompleted: false, order: 1 },
        ],
      },
    },
  });

  await prisma.task.create({
    data: {
      title: 'Fix overdue UTC comparison bug',
      description: '<p>Ensure overdue calculation uses UTC timestamps and excludes completed tasks.</p>',
      status: 'Pending',
      priority: 'Urgent',
      order: 0,
      dueDate: new Date(now - day), // Intentionally overdue
      workspaceId: workspace.id,
      assigneeId: member.id,
      creatorId: admin.id,
    },
  });

  await prisma.task.create({
    data: {
      title: 'Configure Recharts analytics dashboard',
      description: '<p>Display completion trend line chart and assignee distribution pie chart.</p>',
      status: 'Pending',
      priority: 'Medium',
      order: 1,
      dueDate: new Date(now + 5 * day),
      workspaceId: workspace.id,
      assigneeId: admin.id,
      creatorId: member.id,
    },
  });

  await prisma.comment.create({
    data: {
      content: 'Schema indexes verified and ready for concurrent drag-and-drop updates.',
      userId: admin.id,
      taskId: t1.id,
    },
  });

  console.log('Seed completed! Demo accounts: alice@kanban.dev / bob@kanban.dev (password: password123)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
