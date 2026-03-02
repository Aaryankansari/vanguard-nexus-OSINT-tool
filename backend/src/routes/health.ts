import type { FastifyInstance } from 'fastify';
import { supabaseAdmin } from '../lib/supabaseClient.js';
import { ollamaHealthCheck } from '../lib/ollamaClient.js';
import { getLastRunTimes } from '../cron/linkHealthCron.js';

export async function healthRoutes(app: FastifyInstance) {
    app.get('/health', async (_request, reply) => {
        let dbStatus: 'connected' | 'error' = 'error';
        let deadLinkCount = 0;
        let activeLinkCount = 0;
        let totalResources = 0;
        let totalEvents = 0;
        let totalPulseItems = 0;

        try {
            const { count: resCount } = await supabaseAdmin.from('vault_resources').select('*', { count: 'exact', head: true }).eq('archived', false);
            totalResources = resCount || 0;

            const { count: deadCount } = await supabaseAdmin.from('vault_resources').select('*', { count: 'exact', head: true }).eq('link_status', 'dead').eq('archived', false);
            deadLinkCount = deadCount || 0;

            const { count: activeCount } = await supabaseAdmin.from('vault_resources').select('*', { count: 'exact', head: true }).eq('link_status', 'active').eq('archived', false);
            activeLinkCount = activeCount || 0;

            const { count: evtCount } = await supabaseAdmin.from('map_events').select('*', { count: 'exact', head: true }).eq('archived', false);
            totalEvents = evtCount || 0;

            const { count: pulseCount } = await supabaseAdmin.from('pulse_items').select('*', { count: 'exact', head: true }).eq('archived', false);
            totalPulseItems = pulseCount || 0;

            dbStatus = 'connected';
        } catch {
            dbStatus = 'error';
        }

        const ollamaOk = await ollamaHealthCheck();
        const lastRunTimes = getLastRunTimes();

        return reply.send({
            database: dbStatus,
            ollama: ollamaOk ? 'connected' : 'error',
            dead_link_count: deadLinkCount,
            active_link_count: activeLinkCount,
            total_resources: totalResources,
            total_events: totalEvents,
            total_pulse_items: totalPulseItems,
            cron_link_health_last_run: lastRunTimes.linkHealth,
            cron_event_expiry_last_run: lastRunTimes.eventExpiry,
        });
    });
}
