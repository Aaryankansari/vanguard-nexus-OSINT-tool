import type { FastifyInstance } from 'fastify';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { runLinkHealthCheck } from '../cron/linkHealthCron.js';
import { syncOsintData } from '../cron/osintFeeder.js';

export async function adminRoutes(app: FastifyInstance) {
    // Auth enforcement removed for seamless access

    // Trigger manual link health check
    app.post('/link-health/trigger', async (_request, reply) => {
        try {
            await runLinkHealthCheck();
            return reply.send({ status: 'Link health check triggered' });
        } catch (err) {
            return reply.status(500).send({ error: 'Link health check failed' });
        }
    });

    // Trigger manual OSINT sync
    app.post('/osint/sync', async (_request, reply) => {
        try {
            await syncOsintData();
            return reply.send({ status: 'OSINT synchronization triggered' });
        } catch (err: any) {
            return reply.status(500).send({ error: 'OSINT synchronization failed', detail: err.message });
        }
    });
}
