import { useQuery } from '@tanstack/react-query';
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

            const { data, error } = await query;
            if (error) throw error;
            return (data as MapEvent[]) || [];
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

            const { data, error } = await query;
            if (error) throw error;
            return (data as PulseItem[]) || [];
        },
    });
}

export function useRealtimeSubscription() {
    const [newPulseItems, setNewPulseItems] = useState<PulseItem[]>([]);
    const [newMapEvents, setNewMapEvents] = useState<MapEvent[]>([]);
    const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

    useEffect(() => {
        const channel = supabase
            .channel('intelligence-feed')
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pulse_items' }, (payload) => {
                setNewPulseItems((prev) => [payload.new as PulseItem, ...prev]);
            })
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'map_events' }, (payload) => {
                setNewMapEvents((prev) => [payload.new as MapEvent, ...prev]);
            })
            .subscribe();

        channelRef.current = channel;

        return () => {
            if (channelRef.current) {
                supabase.removeChannel(channelRef.current);
            }
        };
    }, []);

    return { newPulseItems, newMapEvents };
}
