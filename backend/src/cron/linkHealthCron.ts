import cron from 'node-cron';
import { supabaseAdmin } from '../lib/supabaseClient.js';

const lastRunTimes = {
    linkHealth: null as string | null,
    eventExpiry: null as string | null,
};

export function getLastRunTimes() {
    return { ...lastRunTimes };
}

export async function runLinkHealthCheck() {
    console.log('[CRON] Starting link health check...');

    const { data: resources, error } = await supabaseAdmin
        .from('vault_resources')
        .select('id, url')
        .eq('archived', false);

    if (error || !resources) {
        console.error('[CRON] Failed to fetch resources:', error);
        return;
    }

    let activeCount = 0;
    let deadCount = 0;

    for (const resource of resources) {
        let isAlive = false;

        try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 10000);

            const response = await fetch(resource.url, {
                method: 'HEAD',
                signal: controller.signal,
                redirect: 'follow',
            });

            clearTimeout(timeout);
            isAlive = response.ok || (response.status >= 300 && response.status < 400);
        } catch {
            // First attempt failed, retry after 30 seconds
            await new Promise((r) => setTimeout(r, 30000));

            try {
                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), 10000);

                const response = await fetch(resource.url, {
                    method: 'HEAD',
                    signal: controller.signal,
                    redirect: 'follow',
                });

                clearTimeout(timeout);
                isAlive = response.ok || (response.status >= 300 && response.status < 400);
            } catch {
                isAlive = false;
            }
        }

        const status = isAlive ? 'active' : 'dead';
        if (isAlive) activeCount++;
        else deadCount++;

        await supabaseAdmin
            .from('vault_resources')
            .update({
                link_status: status,
                last_checked_at: new Date().toISOString(),
            })
            .eq('id', resource.id);
    }

    lastRunTimes.linkHealth = new Date().toISOString();
    console.log(`[CRON] Link health check complete: ${activeCount} active, ${deadCount} dead out of ${resources.length}`);
}

export function startLinkHealthCron() {
    const schedule = process.env.LINK_HEALTH_CRON_SCHEDULE || '0 2 * * *';

    if (!cron.validate(schedule)) {
        console.error(`[CRON] Invalid link health schedule: ${schedule}`);
        return;
    }

    cron.schedule(schedule, () => {
        runLinkHealthCheck().catch((err) => {
            console.error('[CRON] Link health check error:', err);
        });
    });

    console.log(`[CRON] Link health monitor scheduled: ${schedule}`);
}
