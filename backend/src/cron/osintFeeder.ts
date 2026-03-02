import cron from 'node-cron';
import { execSync } from 'child_process';
import { supabaseAdmin as supabase } from '../lib/supabaseClient.js';

const GDELT_GEO_URL = 'https://api.gdeltproject.org/api/v2/geo/geo';

async function robustFetch(url: string, headers: any = {}, format: 'json' | 'text' = 'json'): Promise<any> {
    try {
        const response = await fetch(url, { headers });
        if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
        return format === 'json' ? await response.json() : await response.text();
    } catch (err) {
        console.warn(`Standard fetch failed for ${url.split('?')[0]}, attempting curl fallback...`);
        try {
            const curlCmd = `curl.exe -s -k -L -A "Vanguard-Nexus/2.0 OSINT" "${url}"`;
            const output = execSync(curlCmd, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
            return format === 'json' ? JSON.parse(output) : output;
        } catch (curlErr: any) {
            console.error(`Status: Global Fetch Failure for ${url.split('?')[0]}:`, curlErr.message);
            throw curlErr;
        }
    }
}

async function fetchGdeltEvents(query: string, layer: string): Promise<any[]> {
    try {
        const params = new URLSearchParams({
            query,
            format: 'geojson',
            maxrecords: '100',
            timespan: '24h',
        });

        const data = await robustFetch(`${GDELT_GEO_URL}?${params}`, {
            'User-Agent': 'Vanguard-Nexus/2.0 OSINT'
        });

        const features = data?.features || [];

        return features.map((f: any) => ({
            title: `${f.properties.name} (${f.properties.count || 1} reports)`,
            description: `Aggregated news reports mentioning ${query} at this location.`,
            layer,
            severity: (f.properties.count || 0) > 20 ? 'high' : (f.properties.count || 0) > 10 ? 'medium' : 'low',
            lat: f.geometry.coordinates[1],
            lng: f.geometry.coordinates[0],
            source: 'GDELT',
            source_url: f.properties.shareurl || '',
            expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        })).filter((e: any) => e.lat !== 0 || e.lng !== 0);
    } catch (err) {
        return [];
    }
}

async function fetchUcdpConflictEvents(): Promise<any[]> {
    try {
        const data = await robustFetch('https://ucdpapi.pcr.uu.se/api/gedevents/25.1?pagesize=50', {
            'User-Agent': 'Vanguard-Nexus/2.0 OSINT'
        });

        const events = data?.Result || [];

        return events.map((e: any) => ({
            title: `Conflict: ${e.side_a} vs ${e.side_b}`,
            description: e.source_original ? `Source: ${e.source_original}` : `Violence event in ${e.country}`,
            layer: 'conflict',
            severity: e.best > 10 ? 'high' : e.best > 0 ? 'medium' : 'low',
            lat: Number(e.latitude) || 0,
            lng: Number(e.longitude) || 0,
            source: 'UCDP',
            source_url: 'https://ucdp.uu.se/downloads/index.html#ged_global',
            expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        })).filter((e: any) => e.lat !== 0 || e.lng !== 0);
    } catch (err) {
        console.error('Status: UCDP Extraction Failure:', err);
        return [];
    }
}

async function fetchRssFeed(url: string, sourceName: string): Promise<any[]> {
    try {
        const xml = await robustFetch(url, {
            'User-Agent': 'Vanguard-Nexus/2.0 OSINT'
        }, 'text');

        const items: any[] = [];
        const itemRegex = /<item[\s>]([\s\S]*?)<\/item>/gi;

        const matches = [...xml.matchAll(itemRegex)];
        for (const match of matches.slice(0, 10)) {
            const block = match[1];
            const titleMatch = block.match(/<title[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
            const linkMatch = block.match(/<link[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/link>/i);
            const descMatch = block.match(/<description[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/description>/i);
            const pubDateMatch = block.match(/<pubDate[^>]*>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/pubDate>/i);

            if (!titleMatch) continue;

            const title = titleMatch[1].trim();
            const content = descMatch ? descMatch[1].trim() : '';
            const source_url = linkMatch ? linkMatch[1].trim() : '';

            let severity: 'low' | 'medium' | 'high' | 'critical' = 'medium';
            const lowerTitle = title.toLowerCase();
            if (lowerTitle.includes('critical') || lowerTitle.includes('emergency') || lowerTitle.includes('breaking')) severity = 'high';
            if (lowerTitle.includes('attack') || lowerTitle.includes('bomb') || lowerTitle.includes('fire')) severity = 'high';
            if (lowerTitle.includes('nuclear') || lowerTitle.includes('war')) severity = 'critical';

            items.push({
                title,
                content: content.replace(/<[^>]*>/g, '').slice(0, 500),
                source_name: sourceName,
                source_url,
                severity,
                created_at: pubDateMatch ? (isNaN(Date.parse(pubDateMatch[1])) ? new Date().toISOString() : new Date(pubDateMatch[1]).toISOString()) : new Date().toISOString()
            });
        }
        return items;
    } catch (err) {
        console.error(`Status: RSS Extraction Failure (${sourceName}):`, err);
        return [];
    }
}

export async function syncOsintData() {
    console.log('🔄 Init: Global Intelligence Sync...');

    const protests = await fetchGdeltEvents('protest', 'protest');
    const infrastructure = await fetchGdeltEvents('infrastructure', 'infrastructure');
    const cyber = await fetchGdeltEvents('cyber', 'cyber');
    const military = await fetchGdeltEvents('"military base" OR "naval base" OR "air base"', 'infrastructure');
    const hotspots = await fetchGdeltEvents('"nuclear" OR "sanctions" OR "unrest"', 'cbrn');
    const conflicts = await fetchUcdpConflictEvents();

    const allMapEvents = [...protests, ...infrastructure, ...cyber, ...military, ...hotspots, ...conflicts];

    const rssFeeds = [
        { url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml', name: 'NYT' },
        { url: 'https://feeds.bbci.co.uk/news/world/rss.xml', name: 'BBC' },
        { url: 'https://www.aljazeera.com/xml/rss/all.xml', name: 'Al Jazeera' },
        { url: 'https://www.defense.gov/DesktopModules/ArticleCS/RSS.ashx?ContentType=1&Site=945&max=10', name: 'Pentagon' }
    ];

    const allPulseItems: any[] = [];
    for (const feed of rssFeeds) {
        const items = await fetchRssFeed(feed.url, feed.name);
        allPulseItems.push(...items);
    }

    if (allMapEvents.length > 0) {
        console.log(`📥 Injecting ${allMapEvents.length} geo-spatial signals...`);
        try {
            const { error: mapError } = await supabase
                .from('map_events')
                .insert(allMapEvents);
            if (mapError) console.error('❌ Status: Map Signal Injection Failure:', mapError);
        } catch (dbErr: any) {
            console.error('❌ Status: Map Storage Exception:', dbErr.message);
        }
    }

    if (allPulseItems.length > 0) {
        console.log(`📡 Relaying ${allPulseItems.length} news pulses...`);
        try {
            const { error: pulseError } = await supabase
                .from('pulse_items')
                .insert(allPulseItems);
            if (pulseError) console.error('❌ Status: Pulse Relay Failure:', pulseError);
        } catch (dbErr: any) {
            console.error('❌ Status: Pulse Storage Exception:', dbErr.message);
        }
    }

    console.log('✅ Status: Global Intelligence Grid Synchronized.');
}

export function startOsintFeeder() {
    cron.schedule('0 * * * *', () => {
        syncOsintData();
    });

    console.log('🚀 Initializing OSINT Data Synchronizer...');
    syncOsintData();
}
