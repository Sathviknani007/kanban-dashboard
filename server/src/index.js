const http = require('http');
const env = require('./config/env');
const prisma = require('./config/prisma');
const { createApp } = require('./app');
const { initSocket } = require('./socket');

const app = createApp({ prisma });
const server = http.createServer(app);
const io = initSocket(server, prisma);
app.set('io', io);

server.listen(env.port, () => {
  console.log(`Kanban API & Socket.io server running on port ${env.port}`);
});

async function shutdown() {
  console.log('Shutting down gracefully...');
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
