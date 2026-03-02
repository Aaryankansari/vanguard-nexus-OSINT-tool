import type { Severity } from './events';

export interface PulseItem {
    id: string;
    title: string;
    content: string;
    source_name: string;
    source_url: string;
    severity: Severity;
    lat: number | null;
    lng: number | null;
    archived: boolean;
    created_by: string;
    created_at: string;
}
