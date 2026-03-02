import cron from 'node-cron';
import { supabaseAdmin } from '../lib/supabaseClient.js';
import { getLastRunTimes } from './linkHealthCron.js';

export function startEventExpiryCron() {
    const schedule = process.env.EVENT_EXPIRY_CRON_SCHEDULE || '0 */6 * * *';

    if (!cron.validate(schedule)) {
        console.error(`[CRON] Invalid event expiry schedule: ${schedule}`);
        return;
    }

    cron.schedule(schedule, async () => {
        try {
            console.log('[CRON] Running event expiry check...');

            const now = new Date().toISOString();

            const { data, error } = await supabaseAdmin
                .from('map_events')
                .update({ archived: true })
                .lt('expires_at', now)
                .eq('archived', false)
                .select('id');

            if (error) {
                console.error('[CRON] Event expiry error:', error);
                return;
            }

            const lastRunTimes = getLastRunTimes();
            (lastRunTimes as any).eventExpiry = now;

            console.log(`[CRON] Expired ${data?.length || 0} events`);
        } catch (err) {
            console.error('[CRON] Event expiry error:', err);
        }
    });

    console.log(`[CRON] Event expiry scheduled: ${schedule}`);
}
