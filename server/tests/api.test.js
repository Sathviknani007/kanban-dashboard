const http = require('http');
const request = require('supertest');
const { io: ioClient } = require('socket.io-client');
const { createApp } = require('../src/app');
const { initSocket } = require('../src/socket');
const { createInMemoryPrisma } = require('./helpers/mockPrisma');

describe('Kanban API, RBAC, Concurrency, Analytics, and Socket.io', () => {
  let prismaMock;
  let app;
  let server;
  let io;
  let port;

  let adminToken;
  let memberToken;
  let outsiderToken;
  let adminUser;
  let memberUser;
  let workspaceId;

  beforeAll((done) => {
    prismaMock = createInMemoryPrisma();
    app = createApp({ prisma: prismaMock.client });
    server = http.createServer(app);
    io = initSocket(server, prismaMock.client);
    app.set('io', io);
    server.listen(0, () => {
      port = server.address().port;
      done();
    });
  });

  afterAll((done) => {
    io.close();
    server.close(done);
  });

  test('registers and logs in users, rejecting invalid credentials with 401', async () => {
    const regAdmin = await request(app).post('/api/auth/register').send({
      email: 'admin@team.dev',
      password: 'password123',
      name: 'Admin User',
      role: 'Admin',
    });
    expect(regAdmin.status).toBe(201);
    expect(regAdmin.body.token).toBeTruthy();
    adminUser = regAdmin.body.user;

    const regMember = await request(app).post('/api/auth/register').send({
      email: 'member@team.dev',
      password: 'password123',
      name: 'Member User',
    });
    expect(regMember.status).toBe(201);
    memberUser = regMember.body.user;

    const regOutsider = await request(app).post('/api/auth/register').send({
      email: 'outsider@other.dev',
      password: 'password123',
      name: 'Outsider',
    });
    expect(regOutsider.status).toBe(201);
    outsiderToken = regOutsider.body.token;

    const loginOk = await request(app).post('/api/auth/login').send({
      email: 'admin@team.dev',
      password: 'password123',
    });
    expect(loginOk.status).toBe(200);
    expect(loginOk.body.token).toBeTruthy();
    expect(loginOk.body.user.email).toBe('admin@team.dev');
    adminToken = loginOk.body.token;

    const loginMember = await request(app).post('/api/auth/login').send({
      email: 'member@team.dev',
      password: 'password123',
    });
    expect(loginMember.status).toBe(200);
    memberToken = loginMember.body.token;

    const loginFail = await request(app).post('/api/auth/login').send({
      email: 'admin@team.dev',
      password: 'wrong-password',
    });
    expect(loginFail.status).toBe(401);

    const noToken = await request(app).get('/api/workspaces');
    expect(noToken.status).toBe(401);
  });

  test('creates workspace, enforces Admin role for invites, and blocks non-members with 403', async () => {
    const wsRes = await request(app)
      .post('/api/workspaces')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Core Sprint' });
    expect(wsRes.status).toBe(201);
    workspaceId = wsRes.body.id;
    expect(wsRes.body.myRole).toBe('Admin');

    // Admin invites member
    const inviteRes = await request(app)
      .post(`/api/workspaces/${workspaceId}/invite`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email: 'member@team.dev', role: 'Member' });
    expect(inviteRes.status).toBe(201);

    // Member cannot invite someone else (403)
    const memberInviteAttempt = await request(app)
      .post(`/api/workspaces/${workspaceId}/invite`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ email: 'outsider@other.dev', role: 'Member' });
    expect(memberInviteAttempt.status).toBe(403);

    // Outsider cannot read tasks in workspace (403)
    const outsiderRead = await request(app)
      .get(`/api/workspaces/${workspaceId}/tasks`)
      .set('Authorization', `Bearer ${outsiderToken}`);
    expect(outsiderRead.status).toBe(403);
  });

  test('creates tasks, subtasks, comments, updates drag-and-drop order, and broadcasts WebSocket events', async () => {
    const socket = ioClient(`http://localhost:${port}`, {
      auth: { token: memberToken },
      transports: ['websocket'],
    });

    await new Promise((resolve, reject) => {
      socket.on('connect', () => {
        socket.emit('join_workspace', workspaceId, (ack) => {
          if (ack?.ok) resolve();
          else reject(new Error('Failed to join workspace room'));
        });
      });
      socket.on('connect_error', reject);
    });

    const createdEvents = [];
    const updatedEvents = [];
    const deletedEvents = [];
    socket.on('task_created', (data) => createdEvents.push(data));
    socket.on('task_updated', (data) => updatedEvents.push(data));
    socket.on('task_deleted', (data) => deletedEvents.push(data));

    // Create 3 tasks in Pending and 2 in Processing
    const t1 = await request(app)
      .post(`/api/workspaces/${workspaceId}/tasks`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Setup Database',
        description: '<p>Initialize Prisma</p><script>alert(1)</script>',
        priority: 'High',
        assigneeId: adminUser.id,
        dueDate: new Date(Date.now() - 86400000).toISOString(), // Overdue
      });
    expect(t1.status).toBe(201);
    expect(t1.body.description).not.toContain('<script>');

    const t2 = await request(app)
      .post(`/api/workspaces/${workspaceId}/tasks`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ title: 'Task Two', status: 'Processing', assigneeId: memberUser.id });
    const t3 = await request(app)
      .post(`/api/workspaces/${workspaceId}/tasks`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ title: 'Task Three', status: 'Processing', assigneeId: memberUser.id });
    expect(t2.status).toBe(201);
    expect(t3.status).toBe(201);

    // Subtask & comment
    const subRes = await request(app)
      .post(`/api/tasks/${t1.body.id}/subtasks`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ title: 'Run migrations' });
    expect(subRes.status).toBe(201);

    const comRes = await request(app)
      .post(`/api/tasks/${t1.body.id}/comments`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ content: 'Working on this now' });
    expect(comRes.status).toBe(201);

    // Outsider cannot modify task (403)
    const outsiderMutate = await request(app)
      .put(`/api/tasks/${t1.body.id}`)
      .set('Authorization', `Bearer ${outsiderToken}`)
      .send({ status: 'Done' });
    expect(outsiderMutate.status).toBe(403);

    // Worked example drag-and-drop update: PUT /api/tasks/:id { status: "Processing", order: 2 }
    const moveRes = await request(app)
      .put(`/api/tasks/${t1.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Processing', order: 2 });
    expect(moveRes.status).toBe(200);
    expect(moveRes.body.status).toBe('Processing');
    expect(moveRes.body.order).toBe(2);
    expect(moveRes.body.updatedAt).toBeTruthy();

    // Concurrent moves on tasks into Processing simultaneously
    await Promise.all([
      request(app)
        .put(`/api/tasks/${t1.body.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'Processing', order: 0 }),
      request(app)
        .put(`/api/tasks/${t2.body.id}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ status: 'Processing', order: 0 }),
    ]);

    const listRes = await request(app)
      .get(`/api/workspaces/${workspaceId}/tasks`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body)).toBe(true);

    const processingOrders = listRes.body
      .filter((t) => t.status === 'Processing')
      .map((t) => t.order)
      .sort((a, b) => a - b);
    expect(processingOrders).toEqual([0, 1, 2]); // No duplicate order indices!

    // Wait briefly for WebSocket delivery
    await new Promise((r) => setTimeout(r, 80));
    expect(createdEvents.length).toBeGreaterThanOrEqual(3);
    expect(updatedEvents.length).toBeGreaterThanOrEqual(3);

    // Create a Done overdue task to verify Done tasks are excluded from overdueTasks
    const doneOverdue = await request(app)
      .post(`/api/workspaces/${workspaceId}/tasks`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Completed Past Due',
        status: 'Done',
        dueDate: new Date(Date.now() - 86400000 * 3).toISOString(),
        assigneeId: adminUser.id,
      });
    expect(doneOverdue.status).toBe(201);

    const analyticsRes = await request(app)
      .get(`/api/workspaces/${workspaceId}/analytics`)
      .set('Authorization', `Bearer ${memberToken}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.totalTasks).toBe(4);
    expect(analyticsRes.body.completedTasks).toBe(1);
    expect(analyticsRes.body.overdueTasks).toBe(1); // Only t1 (Processing), not doneOverdue
    expect(analyticsRes.body.completionPercentage).toBe(25);
    expect(analyticsRes.body.completedOverTime.length).toBeGreaterThanOrEqual(14);
    expect(analyticsRes.body.distributionByAssignee.length).toBeGreaterThanOrEqual(2);

    // Delete a task and check WebSocket event
    const delRes = await request(app)
      .delete(`/api/tasks/${t3.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(200);

    await new Promise((r) => setTimeout(r, 60));
    expect(deletedEvents.some((e) => e.id === t3.body.id)).toBe(true);

    socket.disconnect();
  });
});
