import { useVault } from '@/hooks/useVault';
import { useUIStore } from '@/store/uiStore';
import ResourceCard from './ResourceCard';
import {
    Search, Database, FileText, BookOpen, Crosshair,
    Shield, DollarSign, Megaphone, Building2, Wifi
} from 'lucide-react';
import type { ResourceCategory, ThreatTag } from '@/types/vault';

const categories: { id: ResourceCategory | 'all'; label: string; icon: React.ReactNode }[] = [
    { id: 'all', label: 'All', icon: <Database className="w-3.5 h-3.5" /> },
    { id: 'tools', label: 'Tools', icon: <Crosshair className="w-3.5 h-3.5" /> },
    { id: 'datasets', label: 'Datasets', icon: <FileText className="w-3.5 h-3.5" /> },
    { id: 'papers', label: 'Papers', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'tactics', label: 'Tactics', icon: <Shield className="w-3.5 h-3.5" /> },
];

const threatTags: { id: ThreatTag | 'all'; label: string; icon: React.ReactNode }[] = [
    { id: 'all', label: 'All', icon: null },
    { id: 'CBRN', label: 'CBRN', icon: <Shield className="w-3 h-3" /> },
    { id: 'Financial', label: 'Financial', icon: <DollarSign className="w-3 h-3" /> },
    { id: 'Propaganda', label: 'Propaganda', icon: <Megaphone className="w-3 h-3" /> },
    { id: 'Infrastructure', label: 'Infra', icon: <Building2 className="w-3 h-3" /> },
    { id: 'Cyber', label: 'Cyber', icon: <Wifi className="w-3 h-3" /> },
];

export default function VaultPane() {
    const {
        vaultSearch, vaultCategory, vaultThreatFilter,
        setVaultSearch, setVaultCategory, setVaultThreatFilter,
    } = useUIStore();

    const { data: resources = [], isLoading } = useVault(
        vaultCategory as ResourceCategory | 'all',
        vaultThreatFilter as ThreatTag | 'all',
        vaultSearch,
    );

    return (
        <div className="h-full flex flex-col overflow-hidden">
            {/* Header */}
            <div className="p-3 flex-shrink-0" style={{ borderBottom: '1px solid #1E293B' }}>
                <div className="flex items-center gap-2 mb-3">
                    <Database className="w-4 h-4 text-emerald-500" />
                    <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">The Vault</span>
                    <span className="text-[10px] text-slate-500 ml-auto">{resources.length} items</span>
                </div>

                {/* Search */}
                <div className="relative mb-3">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                    <input
                        type="text"
                        value={vaultSearch}
                        onChange={(e) => setVaultSearch(e.target.value)}
                        placeholder="Search resources..."
                        className="w-full pl-8 pr-3 py-2 rounded-lg text-xs text-slate-200 placeholder:text-slate-600 outline-none transition-all focus:ring-1 focus:ring-emerald-500/30"
                        style={{ background: '#1E293B', border: '1px solid #334155' }}
                    />
                </div>

                {/* Category tabs */}
                <div className="flex gap-1 mb-2 flex-wrap">
                    {categories.map((cat) => (
                        <button
                            key={cat.id}
                            onClick={() => setVaultCategory(cat.id)}
                            className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] transition-colors cursor-pointer ${vaultCategory === cat.id
                                    ? 'text-emerald-400 font-medium'
                                    : 'text-slate-500 hover:text-slate-300'
                                }`}
                            style={vaultCategory === cat.id ? { background: 'rgba(16,185,129,0.1)' } : {}}
                        >
                            {cat.icon}
                            {cat.label}
                        </button>
                    ))}
                </div>

                {/* Threat filter */}
                <div className="flex gap-1 flex-wrap">
                    {threatTags.map((tag) => (
                        <button
                            key={tag.id}
                            onClick={() => setVaultThreatFilter(tag.id)}
                            className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] transition-colors cursor-pointer ${vaultThreatFilter === tag.id
                                    ? 'text-amber-400 font-medium'
                                    : 'text-slate-600 hover:text-slate-400'
                                }`}
                            style={vaultThreatFilter === tag.id ? { background: 'rgba(245,158,11,0.1)' } : {}}
                        >
                            {tag.icon}
                            {tag.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Resource list */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                {isLoading ? (
                    [...Array(6)].map((_, i) => (
                        <div key={i} className="skeleton h-20 rounded-lg" />
                    ))
                ) : resources.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-32 text-center px-4">
                        <Database className="w-6 h-6 text-slate-700 mb-2" />
                        <p className="text-xs text-slate-600">No resources found.</p>
                        <p className="text-[10px] text-slate-700">Add resources via the Admin Panel.</p>
                    </div>
                ) : (
                    resources.map((resource) => (
                        <ResourceCard key={resource.id} resource={resource} />
                    ))
                )}
            </div>
        </div>
    );
}
