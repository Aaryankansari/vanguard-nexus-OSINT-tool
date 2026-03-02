import { useState } from 'react';
import { useUIStore } from '@/store/uiStore';
import { useVault } from '@/hooks/useVault';
import ResourceCard from './ResourceCard';
import { Search, Database, FolderOpen, Tag, Filter, Globe, Terminal } from 'lucide-react';
import type { ResourceCategory } from '@/types/vault';

const categories: { id: ResourceCategory | 'all'; label: string; icon: React.ReactNode }[] = [
    { id: 'all', label: 'All', icon: <Globe className="w-4 h-4" /> },
    { id: 'tools', label: 'Tools', icon: <Database className="w-4 h-4" /> },
    { id: 'datasets', label: 'Data', icon: <FolderOpen className="w-4 h-4" /> },
    { id: 'papers', label: 'Papers', icon: <Tag className="w-4 h-4" /> },
    { id: 'tactics', label: 'Tactics', icon: <Filter className="w-4 h-4" /> },
];

const subTags = ['Cyber', 'Infrastructure', 'CBRN', 'Financial', 'Propaganda', 'All'];

export default function VaultPane() {
    const { vaultCategory, setVaultCategory, vaultSearch, setVaultSearch } = useUIStore();
    const [selectedTag, setSelectedTag] = useState('All');
    const { data: resources = [], isLoading } = useVault(
        vaultCategory === 'all' ? undefined : vaultCategory as any,
        selectedTag === 'All' ? undefined : selectedTag,
        vaultSearch
    );

    return (
        <div className="h-full flex flex-col bg-slate-950/40 backdrop-blur-xl border-r border-slate-800/50 relative overflow-hidden group/vault">
            {/* Header */}
            <div className="p-5 flex items-center justify-between border-b border-slate-800/30">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20">
                        <Database className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div>
                        <h2 className="text-sm font-black tracking-widest text-white uppercase font-mono">Intelligence Archive</h2>
                        <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/50 shadow-[0_0_8px_#10b981]" />
                            <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-emerald-500/70 font-mono">Static Assets: Secure</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Tactical Search HUD */}
            <div className="px-5 py-4 bg-slate-900/10 border-b border-slate-800/30">
                <div className="relative group/search overflow-hidden rounded border border-slate-800/50 focus-within:border-emerald-500/30 transition-all bg-slate-950 shadow-inner">
                    <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-emerald-500/20 group-focus-within/search:bg-emerald-500 transition-all" />
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 group-focus-within/search:text-emerald-500 transition-colors" />
                    <input
                        type="text"
                        placeholder="SCAN FOR ACTORS, IDS, OR TAGS..."
                        value={vaultSearch}
                        onChange={(e) => setVaultSearch(e.target.value)}
                        className="w-full bg-transparent py-2.5 pl-11 pr-4 text-[10px] font-bold text-slate-300 placeholder:text-slate-800 outline-none transition-all uppercase tracking-[0.2em] font-mono"
                    />
                </div>
            </div>

            {/* Category Node Grid */}
            <div className="px-5 py-4 bg-slate-950/20">
                <div className="flex items-center gap-1 p-1 bg-slate-900/50 rounded-lg border border-slate-800/50 overflow-x-auto no-scrollbar">
                    {categories.map((cat) => (
                        <button
                            key={cat.id}
                            onClick={() => setVaultCategory(cat.id as any)}
                            className={`flex-1 flex flex-col items-center justify-center py-2.5 rounded text-[9px] font-black uppercase tracking-widest transition-all font-mono min-w-[54px] ${vaultCategory === cat.id
                                    ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-lg'
                                    : 'border border-transparent text-slate-600 hover:text-slate-400 hover:bg-slate-800/30'
                                } cursor-pointer`}
                        >
                            <span className="mb-1.5">{cat.icon}</span>
                            <span className="text-[8px] tracking-tight">{cat.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Tag Filter Deck */}
            <div className="px-5 mb-6 flex flex-wrap gap-1.5">
                {subTags.map((tag) => (
                    <button
                        key={tag}
                        onClick={() => setSelectedTag(tag)}
                        className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border transition-all cursor-pointer font-mono ${selectedTag === tag
                                ? 'bg-slate-800 border-emerald-500/50 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.1)]'
                                : 'bg-transparent border-slate-900 text-slate-500 hover:border-slate-800 hover:text-slate-400'
                            }`}
                    >
                        # {tag}
                    </button>
                ))}
            </div>

            {/* Asset Repository List */}
            <div className="flex-1 overflow-y-auto px-5 pb-8 space-y-6 scrollbar-thin">
                {isLoading ? (
                    [...Array(6)].map((_, i) => <div key={i} className="skeleton h-24 rounded-lg opacity-20" />)
                ) : resources.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 text-center opacity-40 px-6">
                        <Terminal className="w-10 h-10 text-slate-900 mb-3" />
                        <p className="text-[10px] font-black text-slate-700 uppercase tracking-widest leading-relaxed font-mono">
                            No matching intelligence nodes detected in the localized matrix.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        <div className="flex items-center gap-3 mb-4">
                            <span className="text-[8px] font-black text-slate-600 uppercase tracking-[0.3em] font-mono whitespace-nowrap">
                                Resource Layer: {vaultCategory}
                            </span>
                            <div className="h-px flex-1 bg-slate-800/50" />
                        </div>
                        <div className="space-y-2">
                            {resources.map((res) => (
                                <ResourceCard key={res.id} resource={res} />
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Global Matrix Status Footer */}
            <div className="px-5 py-3 bg-[#020617] border-t border-slate-800/50 text-[8px] font-black text-slate-700 uppercase tracking-[0.4em] font-mono text-center">
                Vanguard Archive Protocol v2.4.9
            </div>
        </div>
    );
}
