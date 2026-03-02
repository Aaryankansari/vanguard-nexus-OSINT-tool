import Fastify from 'fastify';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import { authRoutes } from './routes/auth.js';
import { aiRoutes } from './routes/ai.js';
import { adminRoutes } from './routes/admin.js';
import { healthRoutes } from './routes/health.js';
import { startLinkHealthCron } from './cron/linkHealthCron.js';
import { startEventExpiryCron } from './cron/eventExpiryCron.js';
import { startOsintFeeder } from './cron/osintFeeder.js';

const PORT = parseInt(process.env.PORT || '3001');

const app = Fastify({ logger: true });

// Plugins
await app.register(cors, {
    origin: true,
    credentials: true,
});

await app.register(multipart, {
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

// Routes
await app.register(authRoutes, { prefix: '/api/auth' });
await app.register(aiRoutes, { prefix: '/api/ai' });
await app.register(adminRoutes, { prefix: '/api/admin' });
await app.register(healthRoutes, { prefix: '/api' });

// Start cron jobs
startLinkHealthCron();
startEventExpiryCron();
startOsintFeeder();

// Start server
try {
    await app.listen({ port: PORT, host: '0.0.0.0' });
    console.log(`🛡️  Vanguard Nexus Backend running on port ${PORT}`);
} catch (err) {
    app.log.error(err);
    process.exit(1);
}
