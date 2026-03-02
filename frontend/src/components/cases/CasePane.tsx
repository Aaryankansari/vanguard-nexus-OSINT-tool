import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabaseClient';
import { FolderOpen, Trash2, ExternalLink, FileText, Brain, MapPin, Database, Archive } from 'lucide-react';
import { formatTimestamp } from '@/lib/utils';
import { useState } from 'react';

export default function CasePane() {
    const { data: items = [], isLoading, refetch } = useQuery({
        queryKey: ['case-items'],
        queryFn: async () => {
            try {
                const { data, error } = await supabase
                    .from('case_folder_items')
                    .select('*')
                    .order('saved_at', { ascending: false });
                if (error) throw error;
                return data || [];
            } catch (err) {
                console.warn('Case Loader: Supabase connection failure.');
                return [];
            }
        }
    });

    const removeItem = async (id: string) => {
        try {
            await supabase.from('case_folder_items').delete().eq('id', id);
            refetch();
        } catch (err) {
            console.error('Case: Failed to delete element.');
        }
    };

    const getItemIcon = (type: string) => {
        switch (type) {
            case 'resource': return <Database className="w-4 h-4 text-emerald-500" />;
            case 'event': return <MapPin className="w-4 h-4 text-blue-500" />;
            case 'pulse': return <FileText className="w-4 h-4 text-amber-500" />;
            case 'ai_result': return <Brain className="w-4 h-4 text-purple-500" />;
            default: return <FolderOpen className="w-4 h-4 text-slate-500" />;
        }
    };

    return (
        <div className="h-full flex flex-col bg-slate-950/40 backdrop-blur-xl border-l border-slate-800/50 relative overflow-hidden group/cases">
            {/* Header */}
            <div className="p-5 flex items-center justify-between border-b border-slate-800/30">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20">
                        <Archive className="w-4 h-4 text-amber-500" />
                    </div>
                    <div>
                        <h2 className="text-sm font-black tracking-widest text-white uppercase font-mono">Case Archive</h2>
                        <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500/50 shadow-[0_0_8px_#f59e0b]" />
                            <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-amber-500/70 font-mono">Elements: {items.length}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto px-5 space-y-4 py-6 scrollbar-thin">
                {isLoading ? (
                    [...Array(4)].map((_, i) => <div key={i} className="skeleton h-24 rounded-lg opacity-20" />)
                ) : items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 text-center opacity-40 px-6">
                        <FolderOpen className="w-10 h-10 text-slate-800 mb-3" />
                        <p className="text-[10px] font-black text-slate-700 uppercase tracking-widest leading-relaxed font-mono">
                            The workspace is currently vacant.<br />Store intelligence elements for tactical briefing.
                        </p>
                    </div>
                ) : (
                    items.map((item) => (
                        <div
                            key={item.id}
                            className="group/item relative bg-slate-900/40 border border-slate-800/50 rounded-lg p-5 transition-all hover:bg-slate-800/40 hover:border-amber-500/20 animate-fade-in shadow-lg"
                        >
                            {/* Decorative HUD Corners */}
                            <div className="hud-corner hud-corner-tl opacity-0 group-hover/item:opacity-100 transition-opacity border-amber-500/50" />
                            <div className="hud-corner hud-corner-tr opacity-0 group-hover/item:opacity-100 transition-opacity border-amber-500/50" />
                            <div className="hud-corner hud-corner-bl opacity-0 group-hover/item:opacity-100 transition-opacity border-amber-500/50" />
                            <div className="hud-corner hud-corner-br opacity-0 group-hover/item:opacity-100 transition-opacity border-amber-500/50" />

                            <div className="flex items-start gap-3">
                                <div className="mt-0.5">{getItemIcon(item.item_type)}</div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2 mb-2 font-mono">
                                        <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest truncate">
                                            {item.item_type === 'ai_result' ? 'NEURAL SYNC' : item.item_type}
                                        </span>
                                        <span className="text-[8px] font-bold text-slate-700 uppercase tracking-widest">
                                            {formatTimestamp(item.saved_at)}
                                        </span>
                                    </div>
                                    <h4 className="text-[11px] font-black text-slate-200 leading-snug group-hover/item:text-amber-400 transition-colors uppercase tracking-tight font-mono">
                                        {item.label || 'Untitled Element'}
                                    </h4>
                                    {item.notes && (
                                        <p className="text-[10px] text-slate-500 mt-2 font-mono opacity-80 italic line-clamp-2 leading-relaxed">
                                            "{item.notes}"
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="mt-4 pt-4 border-t border-slate-800/30 flex items-center justify-between opacity-0 group-hover/item:opacity-100 transition-opacity">
                                <div className="flex items-center gap-3">
                                    <button className="flex items-center gap-1.5 text-[9px] font-black text-slate-500 hover:text-white uppercase tracking-widest transition-all font-mono">
                                        <ExternalLink className="w-3.5 h-3.5" /> RECALL NODE
                                    </button>
                                </div>
                                <button
                                    onClick={() => removeItem(item.id)}
                                    className="p-1.5 rounded bg-slate-950 border border-slate-800 text-slate-600 hover:text-red-400 hover:border-red-500/30 transition-all cursor-pointer"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Action Footer */}
            <div className="p-5 bg-slate-900/50 border-t border-slate-800/50">
                <button className="w-full py-3 rounded-lg bg-amber-500 text-white text-[10px] font-black uppercase tracking-[0.2em] font-mono hover:bg-amber-400 shadow-lg shadow-amber-500/20 active:scale-95 transition-all cursor-pointer">
                    Compile Operational Brief (PDF)
                </button>
            </div>
        </div>
    );
}
