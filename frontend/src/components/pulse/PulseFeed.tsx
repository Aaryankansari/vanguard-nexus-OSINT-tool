import { usePulseItems } from '@/hooks/useIntelligence';
import { useUIStore } from '@/store/uiStore';
import { severityColor, formatTimestamp, truncateText } from '@/lib/utils';
import type { Severity } from '@/types/events';
import { Radio, Brain, MapPin, Pause, Play, Bookmark, Activity } from 'lucide-react';
import { useState } from 'react';
import { useSaveToCase } from '@/hooks/useCases';

const severities: { id: Severity | 'all'; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'low', label: 'Low' },
    { id: 'medium', label: 'Med' },
    { id: 'high', label: 'High' },
    { id: 'critical', label: 'Crit' },
];

export default function PulseFeed() {
    const { pulseSeverityFilter, setPulseSeverityFilter, sendToAI } = useUIStore();
    const { data: items = [], isLoading } = usePulseItems(pulseSeverityFilter);
    const [isPaused, setIsPaused] = useState(false);
    const { mutate: saveToCase } = useSaveToCase();
    const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

    const handleSave = (item: any) => {
        saveToCase({
            item_type: 'pulse',
            item_id: item.id,
            label: item.title,
            notes: `Source: ${item.source_name || 'Pulse'}`,
        }, {
            onSuccess: () => {
                setSavedIds(prev => new Set(prev).add(item.id));
                setTimeout(() => {
                    setSavedIds(prev => {
                        const next = new Set(prev);
                        next.delete(item.id);
                        return next;
                    });
                }, 2000);
            }
        });
    };

    return (
        <div className="h-full flex flex-col bg-slate-950/40 backdrop-blur-xl border-l border-slate-800/50 relative overflow-hidden group/feed">
            {/* Header */}
            <div className="p-5 flex items-center justify-between border-b border-slate-800/30">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20">
                        <Activity className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div>
                        <h2 className="text-sm font-black tracking-widest text-white uppercase font-mono">Signal Pulse</h2>
                        <div className="flex items-center gap-1.5 mt-0.5">
                            <span className={`w-1.5 h-1.5 rounded-full ${isPaused ? 'bg-slate-600' : 'bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]'}`} />
                            <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-emerald-500/70 font-mono">Live Ingest</span>
                        </div>
                    </div>
                </div>
                <button
                    onClick={() => setIsPaused(!isPaused)}
                    className="p-2 rounded bg-slate-900 border border-slate-800 text-slate-500 hover:text-white transition-all cursor-pointer"
                >
                    {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
            </div>

            {/* Severity Filters HUD */}
            <div className="px-5 py-3 flex items-center justify-between bg-slate-900/20 border-b border-slate-800/30">
                <div className="flex items-center gap-1">
                    {severities.map((s) => (
                        <button
                            key={s.id}
                            onClick={() => setPulseSeverityFilter(s.id)}
                            className={`px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest transition-all font-mono ${pulseSeverityFilter === s.id
                                    ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                                    : 'text-slate-600 hover:text-slate-400 border border-transparent'
                                }`}
                        >
                            {s.label}
                        </button>
                    ))}
                </div>
                <span className="text-[8px] font-bold text-slate-700 font-mono uppercase tracking-widest">
                    Buffer: {items.length}
                </span>
            </div>

            {/* Feed List */}
            <div className="flex-1 overflow-y-auto px-5 space-y-4 py-6 scrollbar-thin">
                {isLoading ? (
                    [...Array(6)].map((_, i) => <div key={i} className="skeleton h-32 rounded-lg opacity-20" />)
                ) : items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 text-center opacity-40">
                        <Radio className="w-10 h-10 text-slate-800 mb-3 animate-flicker" />
                        <p className="text-[10px] text-slate-600 font-black uppercase tracking-[0.2em] font-mono">No Active Signals Detected</p>
                    </div>
                ) : (
                    items.map((item) => (
                        <div
                            key={item.id}
                            className="group/item relative bg-slate-900/40 border border-slate-800/50 rounded-lg p-5 transition-all hover:bg-slate-800/40 hover:border-emerald-500/30 animate-fade-in"
                        >
                            {/* Decorative HUD Corners */}
                            <div className="hud-corner hud-corner-tl opacity-0 group-hover/item:opacity-100 transition-opacity" />
                            <div className="hud-corner hud-corner-tr opacity-0 group-hover/item:opacity-100 transition-opacity" />
                            <div className="hud-corner hud-corner-bl opacity-0 group-hover/item:opacity-100 transition-opacity" />
                            <div className="hud-corner hud-corner-br opacity-0 group-hover/item:opacity-100 transition-opacity" />

                            <div className="flex items-center justify-between mb-3 font-mono">
                                <div className="flex items-center gap-2">
                                    <div
                                        className="w-1.5 h-1.5 rounded-full animate-pulse"
                                        style={{ backgroundColor: severityColor(item.severity), boxShadow: `0 0 8px ${severityColor(item.severity)}` }}
                                    />
                                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">
                                        {item.source_name || 'SIGNAL'}
                                    </span>
                                </div>
                                <span className="text-[8px] font-bold text-slate-600 uppercase tracking-widest">
                                    {formatTimestamp(item.created_at)}
                                </span>
                            </div>

                            <h4 className="text-[11px] font-black text-slate-200 leading-tight mb-3 group-hover/item:text-emerald-400 transition-colors uppercase tracking-tight font-mono">
                                {item.title}
                            </h4>

                            <p className="text-[10px] text-slate-500 leading-relaxed line-clamp-2 mb-4 italic font-mono opacity-80">
                                "{truncateText(item.content || '', 180)}"
                            </p>

                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => sendToAI(item.content || item.title)}
                                    className="flex-1 flex items-center justify-center gap-2 py-2 rounded bg-slate-950 border border-slate-800 text-[9px] font-black text-slate-500 uppercase tracking-widest hover:text-emerald-400 hover:border-emerald-500/30 transition-all cursor-pointer font-mono"
                                >
                                    <Brain className="w-3 h-3" />
                                    Synthesize
                                </button>
                                <button
                                    onClick={() => handleSave(item)}
                                    className={`p-2 rounded border transition-all cursor-pointer ${savedIds.has(item.id)
                                            ? 'bg-amber-500/10 border-amber-500/30 text-amber-500'
                                            : 'bg-slate-950 border-slate-800 text-slate-600 hover:text-amber-400 hover:border-amber-500/30'
                                        }`}
                                >
                                    <Bookmark className={`w-3.5 h-3.5 ${savedIds.has(item.id) ? 'fill-amber-500' : ''}`} />
                                </button>
                                <button
                                    className="p-2 rounded bg-slate-950 border border-slate-800 text-slate-600 hover:text-emerald-400 hover:border-emerald-500/30 transition-all cursor-pointer"
                                    title="Reference Geolocation"
                                >
                                    <MapPin className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
