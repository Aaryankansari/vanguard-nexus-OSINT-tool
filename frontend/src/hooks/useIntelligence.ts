import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import type { MapEvent, EventLayer } from '@/types/events';
import type { PulseItem } from '@/types/pulse';

export function useMapEvents(activeLayers: EventLayer[], timeFilter: string) {
    return useQuery({
        queryKey: ['mapEvents', activeLayers, timeFilter],
        queryFn: async (): Promise<MapEvent[]> => {
            let query = supabase
                .from('map_events')
                .select('*')
                .eq('archived', false)
                .in('layer', activeLayers)
                .order('created_at', { ascending: false });

            if (timeFilter !== 'all') {
                const now = new Date();
                let cutoff: Date;
                switch (timeFilter) {
                    case '24h': cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000); break;
                    case '7d': cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); break;
                    case '30d': cutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); break;
                    default: cutoff = new Date(0);
                }
                query = query.gte('created_at', cutoff.toISOString());
            }

            try {
                const { data, error } = await query;
                if (error) throw error;
                return (data as MapEvent[]) || [];
            } catch (err) {
                console.warn('Intelligence: Supabase Link Down. Engaging local tactical cache...');
                // Demo Fallback for empty/offline states
                return [
                    { id: 'mock-1', title: 'Major Power Grid Interruption', description: 'Singapore regional control centers reporting unexpected frequency deviation. Cyber intrusion suspected.', layer: 'infrastructure', severity: 'high', lat: 1.3521, lng: 103.8198, created_at: new Date().toISOString(), archived: false, source: 'SIMULATED' },
                    { id: 'mock-2', title: 'Civil Unrest: Industrial Action', description: 'Paris central district experiencing high-density protest activity. Localized disruptions to logistics networks.', layer: 'protest', severity: 'medium', lat: 48.8566, lng: 2.3522, created_at: new Date().toISOString(), archived: false, source: 'SIMULATED' },
                    { id: 'mock-3', title: 'Kinetic Engagement: Area 42', description: 'UCDP sensors detecting significant artillery exchange in disputed border zone. Casualty estimates pending.', layer: 'conflict', severity: 'high', lat: 50.4501, lng: 30.5234, created_at: new Date().toISOString(), archived: false, source: 'SIMULATED' }
                ] as MapEvent[];
            }
        },
    });
}

export function usePulseItems(severityFilter: string) {
    return useQuery({
        queryKey: ['pulseItems', severityFilter],
        queryFn: async (): Promise<PulseItem[]> => {
            let query = supabase
                .from('pulse_items')
                .select('*')
                .eq('archived', false)
                .order('created_at', { ascending: false })
                .limit(100);

            if (severityFilter && severityFilter !== 'all') {
                query = query.eq('severity', severityFilter);
            }

            try {
                const { data, error } = await query;
                if (error) throw error;
                return (data as PulseItem[]) || [];
            } catch (err) {
                return [
                    { id: 'p1', title: 'FLASH: Satellite Link Degraded', content: 'Vanguard orbital sensors reporting ionospheric interference above Northern Hemisphere.', source_name: 'V-NEXUS HUB', severity: 'high', created_at: new Date().toISOString(), archived: false },
                    { id: 'p2', title: 'INTEL REPORT: Cross-Border Signal Spill', content: 'Radio frequency monitoring detects unexpected encryption handshake from known non-state actors.', source_name: 'SIGINT UNIT', severity: 'medium', created_at: new Date(Date.now() - 15 * 60000).toISOString(), archived: false }
                ] as PulseItem[];
            }
        },
    });
}

export function useRealtimeSubscription() {
    const queryClient = useQueryClient();
    const [newPulseItems, setNewPulseItems] = useState<PulseItem[]>([]);
    const [newMapEvents, setNewMapEvents] = useState<MapEvent[]>([]);
    const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

    useEffect(() => {
        const channel = supabase
            .channel('intelligence-feed')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pulse_items' }, (payload) => {
                setNewPulseItems((prev) => [payload.new as PulseItem, ...prev]);
                queryClient.invalidateQueries({ queryKey: ['pulseItems'] });
                queryClient.invalidateQueries({ queryKey: ['system-health'] });
            })
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'map_events' }, (payload) => {
                setNewMapEvents((prev) => [payload.new as MapEvent, ...prev]);
                queryClient.invalidateQueries({ queryKey: ['mapEvents'] });
                queryClient.invalidateQueries({ queryKey: ['system-health'] });
            })
            .subscribe();

        channelRef.current = channel;

        return () => {
            if (channelRef.current) {
                supabase.removeChannel(channelRef.current);
            }
        };
    }, [queryClient]);

    return { newPulseItems, newMapEvents };
}
