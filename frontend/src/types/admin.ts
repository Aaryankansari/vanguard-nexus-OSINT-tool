export interface AdminUser {
    id: string;
    email: string;
    display_name: string;
    is_active: boolean;
    created_at: string;
    last_login_at: string;
}

export interface SystemHealth {
    database: 'connected' | 'error';
    ollama: 'connected' | 'error';
    cron_link_health_last_run: string | null;
    cron_event_expiry_last_run: string | null;
    dead_link_count: number;
    active_link_count: number;
    total_resources: number;
    total_events: number;
    total_pulse_items: number;
}

export interface CaseFolderItem {
    id: string;
    user_id: string;
    item_type: 'resource' | 'event' | 'pulse' | 'ai_result';
    item_id: string;
    label: string;
    notes: string;
    saved_at: string;
}
