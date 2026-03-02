export type ThreatTag = 'CBRN' | 'Financial' | 'Propaganda' | 'Infrastructure' | 'Cyber';
export type LinkStatus = 'active' | 'dead' | 'unchecked';
export type ResourceCategory = 'tools' | 'datasets' | 'papers' | 'tactics';
export type SourceType = 'Website' | 'PDF' | 'API' | 'Database' | 'Repository';

export interface VaultResource {
    id: string;
    title: string;
    description: string;
    url: string;
    category: ResourceCategory;
    threat_tags: ThreatTag[];
    source_type: SourceType;
    link_status: LinkStatus;
    last_checked_at: string | null;
    archived: boolean;
    created_by: string;
    created_at: string;
}
