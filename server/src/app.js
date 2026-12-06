const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const defaultPrisma = require('./config/prisma');
const authRoutes = require('./routes/authRoutes');
const workspaceRoutes = require('./routes/workspaceRoutes');
const taskRoutes = require('./routes/taskRoutes');

function createApp({ prisma = defaultPrisma, io = null } = {}) {
  const app = express();

  app.set('prisma', prisma);
  if (io) {
    app.set('io', io);
  }

  app.use(helmet());
  app.use(
    cors({
      origin:
        env.clientOrigin === '*'
          ? true
          : [env.clientOrigin, 'http://localhost:5173', 'http://localhost:3000'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/workspaces', workspaceRoutes);
  app.use('/api/tasks', taskRoutes);

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
  });

  // Centralized error handler
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.isOperational) {
      return res.status(err.statusCode).json({
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      });
    }

    if (err.code === 'P2002') {
      return res.status(409).json({ message: 'Duplicate resource conflict' });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ message: 'Requested record not found' });
    }

    if (env.nodeEnv !== 'test') {
      console.error('Unhandled server error:', err);
    }

    return res.status(500).json({
      message: 'Internal server error',
    });
  });

  return app;
}

module.exports = { createApp };
