export type EventLayer = 'conflict' | 'cyber' | 'infrastructure' | 'protest' | 'cbrn';
export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface MapEvent {
    id: string;
    title: string;
    description: string;
    layer: EventLayer;
    severity: Severity;
    lat: number;
    lng: number;
    source: string;
    source_url: string;
    expires_at: string;
    archived: boolean;
    created_at: string;
}
