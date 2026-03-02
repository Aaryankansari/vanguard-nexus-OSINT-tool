import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabaseClient';
import type { SaveToCasePayload } from '@/types/cases';

export function useSaveToCase() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (payload: SaveToCasePayload) => {
            const { data, error } = await supabase
                .from('case_folder_items')
                .insert({
                    item_type: payload.item_type,
                    item_id: payload.item_id,
                    label: payload.label,
                    notes: payload.notes || null,
                    user_id: payload.user_id || '00000000-0000-0000-0000-000000000000', // Our Public Analyst ID
                })
                .select()
                .single();

            if (error) throw error;
            return data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['case-items'] });
        },
    });
}
