import { usePulseItems } from '@/hooks/useIntelligence';
import { useUIStore } from '@/store/uiStore';
import { severityColor, formatTimestamp, truncateText, getProxyUrl } from '@/lib/utils';
import type { Severity } from '@/types/events';
import {
    Radio, Brain, MapPin, ExternalLink, Filter
} from 'lucide-react';

const severities: { id: Severity | 'all'; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'critical', label: 'Critical' },
    { id: 'high', label: 'High' },
    { id: 'medium', label: 'Medium' },
    { id: 'low', label: 'Low' },
];

export default function PulseFeed() {
    const { pulseSeverityFilter, setPulseSeverityFilter, sendToAI } = useUIStore();
    const { data: items = [], isLoading } = usePulseItems(pulseSeverityFilter);

    return (
        <div className="h-full flex flex-col overflow-hidden">
            {/* Header */}
            <div className="p-3 flex-shrink-0" style={{ borderBottom: '1px solid #1E293B' }}>
                <div className="flex items-center gap-2 mb-3">
                    <div className="relative">
                        <Radio className="w-4 h-4 text-emerald-500" />
                        <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    </div>
                    <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Live Pulse</span>
                    <span className="text-[10px] text-slate-500 ml-auto">{items.length} items</span>
                </div>

                {/* Severity filter */}
                <div className="flex items-center gap-1">
                    <Filter className="w-3 h-3 text-slate-500 mr-1" />
                    {severities.map((s) => (
                        <button
                            key={s.id}
                            onClick={() => setPulseSeverityFilter(s.id)}
                            className={`px-2 py-0.5 rounded text-[10px] transition-colors cursor-pointer ${pulseSeverityFilter === s.id
                                    ? 'font-medium'
                                    : 'text-slate-600 hover:text-slate-400'
                                }`}
                            style={
                                pulseSeverityFilter === s.id
                                    ? { background: `${s.id !== 'all' ? severityColor(s.id) : '#10B981'}15`, color: s.id !== 'all' ? severityColor(s.id) : '#10B981' }
                                    : {}
                            }
                        >
                            {s.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Feed */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                {isLoading ? (
                    [...Array(8)].map((_, i) => <div key={i} className="skeleton h-28 rounded-lg" />)
                ) : items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-32 text-center px-4">
                        <Radio className="w-6 h-6 text-slate-700 mb-2" />
                        <p className="text-xs text-slate-600">No pulse items.</p>
                        <p className="text-[10px] text-slate-700">Items are added via the Admin Panel.</p>
                    </div>
                ) : (
                    items.map((item) => (
                        <div
                            key={item.id}
                            className="p-3 rounded-lg transition-all hover:bg-slate-800/30 animate-fade-in"
                            style={{ background: '#1E293B', border: '1px solid rgba(51,65,85,0.5)' }}
                        >
                            {/* Severity + time */}
                            <div className="flex items-center justify-between mb-1.5">
                                <div className="flex items-center gap-1.5">
                                    <span
                                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold uppercase tracking-wide ${item.severity === 'critical' ? 'animate-severity-pulse' : ''
                                            }`}
                                        style={{
                                            background: `${severityColor(item.severity)}15`,
                                            color: severityColor(item.severity),
                                        }}
                                    >
                                        {item.severity}
                                    </span>
                                    {item.source_name && (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded text-slate-500" style={{ background: '#334155' }}>
                                            {item.source_name}
                                        </span>
                                    )}
                                </div>
                                <span className="text-[10px] text-slate-600">{formatTimestamp(item.created_at)}</span>
                            </div>

                            {/* Title */}
                            <h4 className="text-xs font-medium text-slate-200 mb-1 leading-snug">{item.title}</h4>

                            {/* Content preview */}
                            {item.content && (
                                <p className="text-[11px] text-slate-500 leading-relaxed mb-2">
                                    {truncateText(item.content, 280)}
                                </p>
                            )}

                            {/* Actions */}
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => sendToAI(item.content || item.title)}
                                    className="flex items-center gap-1 px-2 py-1 rounded text-[10px] text-emerald-400 hover:bg-emerald-500/10 transition-colors cursor-pointer"
                                >
                                    <Brain className="w-3 h-3" /> Summarize
                                </button>
                                {item.lat && item.lng && (
                                    <button className="flex items-center gap-1 px-2 py-1 rounded text-[10px] text-blue-400 hover:bg-blue-500/10 transition-colors cursor-pointer">
                                        <MapPin className="w-3 h-3" /> Pin to Map
                                    </button>
                                )}
                                {item.source_url && (
                                    <a
                                        href={getProxyUrl(item.source_url)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex items-center gap-1 px-2 py-1 rounded text-[10px] text-slate-500 hover:text-slate-300 transition-colors ml-auto"
                                    >
                                        <ExternalLink className="w-3 h-3" />
                                    </a>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
