const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const defaultPrisma = require('../config/prisma');

function workspaceRoom(workspaceId) {
  return `workspace:${workspaceId}`;
}

function initSocket(httpServer, prismaInstance = defaultPrisma) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientOrigin === '*' ? true : [env.clientOrigin, 'http://localhost:5173', 'http://localhost:3000'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const authHeader = socket.handshake.headers?.authorization;
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.query?.token ||
        (authHeader && authHeader.startsWith('Bearer ')
          ? authHeader.slice(7).trim()
          : null);

      if (!token) {
        return next(new Error('Authentication error: token required'));
      }

      const payload = jwt.verify(token, env.jwtSecret);
      const user = await prismaInstance.user.findUnique({
        where: { id: payload.userId || payload.id },
        select: { id: true, email: true, name: true, role: true },
      });

      if (!user) {
        return next(new Error('Authentication error: user not found'));
      }

      socket.user = user;
      return next();
    } catch (err) {
      return next(new Error('Authentication error: invalid token'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('join_workspace', async (workspaceId, callback) => {
      try {
        if (!workspaceId || typeof workspaceId !== 'string') {
          if (typeof callback === 'function') callback({ ok: false, error: 'Invalid workspaceId' });
          return;
        }

        const membership = await prismaInstance.workspaceMember.findUnique({
          where: {
            workspaceId_userId: {
              workspaceId,
              userId: socket.user.id,
            },
          },
        });

        if (!membership) {
          if (typeof callback === 'function') callback({ ok: false, error: 'Forbidden' });
          return;
        }

        await socket.join(workspaceRoom(workspaceId));
        if (typeof callback === 'function') callback({ ok: true, room: workspaceRoom(workspaceId) });
      } catch (err) {
        if (typeof callback === 'function') callback({ ok: false, error: 'Failed to join workspace' });
      }
    });

    socket.on('leave_workspace', async (workspaceId) => {
      if (workspaceId && typeof workspaceId === 'string') {
        await socket.leave(workspaceRoom(workspaceId));
      }
    });
  });

  return io;
}

function emitWorkspaceEvent(reqOrIo, workspaceId, eventName, payload) {
  const io =
    reqOrIo && typeof reqOrIo.to === 'function'
      ? reqOrIo
      : reqOrIo?.app?.get?.('io');

  if (io && workspaceId) {
    io.to(workspaceRoom(workspaceId)).emit(eventName, payload);
  }
}

module.exports = {
  initSocket,
  emitWorkspaceEvent,
  workspaceRoom,
};
