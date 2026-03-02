export type CaseItemType = 'resource' | 'event' | 'pulse' | 'ai_result';

export interface CaseItem {
    id: string;
    user_id: string | null;
    item_type: CaseItemType;
    item_id: string | null;
    label: string | null;
    notes: string | null;
    saved_at: string;
}

export interface SaveToCasePayload {
    item_type: CaseItemType;
    item_id?: string;
    label: string;
    notes?: string;
    user_id?: string;
}
