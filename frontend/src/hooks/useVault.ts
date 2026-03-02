import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabaseClient';
import type { VaultResource, ResourceCategory, ThreatTag } from '@/types/vault';

export function useVault(category?: ResourceCategory | 'all', threatFilter?: ThreatTag | 'all', search?: string) {
    return useQuery({
        queryKey: ['vault', category, threatFilter, search],
        queryFn: async (): Promise<VaultResource[]> => {
            let query = supabase
                .from('vault_resources')
                .select('*')
                .eq('archived', false)
                .order('created_at', { ascending: false });

            if (category && category !== 'all') {
                query = query.eq('category', category);
            }
            if (threatFilter && threatFilter !== 'all') {
                query = query.contains('threat_tags', [threatFilter]);
            }
            if (search && search.trim()) {
                query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
            }

            const { data, error } = await query;
            if (error) throw error;
            return (data as VaultResource[]) || [];
        },
    });
}
