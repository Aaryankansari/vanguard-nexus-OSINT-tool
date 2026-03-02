import { useEffect, useRef, useState } from 'react';
import { useUIStore } from '@/store/uiStore';
import { useMapEvents } from '@/hooks/useIntelligence';
import { layerColor, severityColor, formatTimestamp } from '@/lib/utils';
import type { MapEvent, EventLayer } from '@/types/events';
import {
    Layers, Clock, Crosshair, Zap, Building2, Users, AlertTriangle,
    X, ExternalLink, Brain, ChevronDown
} from 'lucide-react';

const layerConfig: { id: EventLayer; label: string; icon: React.ReactNode }[] = [
    { id: 'conflict', label: 'Conflict', icon: <Crosshair className="w-3 h-3" /> },
    { id: 'cyber', label: 'Cyber', icon: <Zap className="w-3 h-3" /> },
    { id: 'infrastructure', label: 'Infra', icon: <Building2 className="w-3 h-3" /> },
    { id: 'protest', label: 'Protest', icon: <Users className="w-3 h-3" /> },
    { id: 'cbrn', label: 'CBRN', icon: <AlertTriangle className="w-3 h-3" /> },
];

const timeFilters = [
    { id: '24h' as const, label: '24h' },
    { id: '7d' as const, label: '7d' },
    { id: '30d' as const, label: '30d' },
    { id: 'all' as const, label: 'All' },
];

export default function TacticalMap() {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const { activeLayers, timeFilter, toggleLayer, setTimeFilter, sendToAI } = useUIStore();
    const { data: events = [] } = useMapEvents(activeLayers, timeFilter);
    const [selectedEvent, setSelectedEvent] = useState<MapEvent | null>(null);
    const [mapLoaded, setMapLoaded] = useState(false);

    // Render map markers as CSS dots on a dark canvas (works without Mapbox token)
    useEffect(() => {
        setMapLoaded(true);
    }, []);

    const projectToScreen = (lat: number, lng: number, width: number, height: number) => {
        const x = ((lng + 180) / 360) * width;
        const latRad = (lat * Math.PI) / 180;
        const mercN = Math.log(Math.tan(Math.PI / 4 + latRad / 2));
        const y = height / 2 - (mercN * height) / (2 * Math.PI);
        return { x, y };
    };

    return (
        <div className="relative w-full h-full overflow-hidden" style={{ background: '#020617' }}>
            {/* Map background with grid */}
            <div
                ref={mapContainerRef}
                className="absolute inset-0"
                style={{
                    background: `
            radial-gradient(ellipse at 50% 40%, rgba(16,185,129,0.03) 0%, transparent 60%),
            linear-gradient(180deg, #020617 0%, #0a1628 100%)
          `,
                }}
            >
                {/* Grid lines */}
                <div className="absolute inset-0 opacity-[0.04]" style={{
                    backgroundImage: `linear-gradient(rgba(16,185,129,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.5) 1px, transparent 1px)`,
                    backgroundSize: '80px 80px',
                }} />

                {/* Simple world outline for visual context */}
                <svg className="absolute inset-0 w-full h-full opacity-[0.06]" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid meet">
                    <ellipse cx="500" cy="250" rx="450" ry="200" fill="none" stroke="#10B981" strokeWidth="1" />
                    <line x1="50" y1="250" x2="950" y2="250" stroke="#10B981" strokeWidth="0.5" />
                    <line x1="500" y1="50" x2="500" y2="450" stroke="#10B981" strokeWidth="0.5" />
                </svg>

                {/* Event markers */}
                {mapLoaded && mapContainerRef.current && events.map((evt) => {
                    const container = mapContainerRef.current!;
                    const pos = projectToScreen(evt.lat, evt.lng, container.clientWidth, container.clientHeight);
                    return (
                        <button
                            key={evt.id}
                            onClick={() => setSelectedEvent(evt)}
                            className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all hover:scale-150 cursor-pointer z-10"
                            style={{
                                left: `${pos.x}px`,
                                top: `${pos.y}px`,
                            }}
                            title={evt.title}
                        >
                            <div
                                className={`w-3 h-3 rounded-full ${evt.severity === 'critical' ? 'animate-severity-pulse' : ''}`}
                                style={{
                                    background: layerColor(evt.layer),
                                    boxShadow: `0 0 8px ${layerColor(evt.layer)}80`,
                                }}
                            />
                        </button>
                    );
                })}
            </div>

            {/* Layer toggle toolbar */}
            <div className="absolute top-3 left-3 z-20">
                <div className="flex items-center gap-1 p-1 rounded-lg backdrop-blur-sm" style={{ background: 'rgba(15,23,42,0.85)', border: '1px solid #334155' }}>
                    <div className="px-2 py-1 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider font-medium">Layers</span>
                    </div>
                    {layerConfig.map((layer) => (
                        <button
                            key={layer.id}
                            onClick={() => toggleLayer(layer.id)}
                            className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] transition-all cursor-pointer ${activeLayers.includes(layer.id) ? 'text-white font-medium' : 'text-slate-600'
                                }`}
                            style={activeLayers.includes(layer.id) ? { background: `${layerColor(layer.id)}20` } : {}}
                        >
                            <span className="w-1.5 h-1.5 rounded-full" style={{ background: activeLayers.includes(layer.id) ? layerColor(layer.id) : '#475569' }} />
                            {layer.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Time filter */}
            <div className="absolute top-3 right-3 z-20">
                <div className="flex items-center gap-1 p-1 rounded-lg backdrop-blur-sm" style={{ background: 'rgba(15,23,42,0.85)', border: '1px solid #334155' }}>
                    <Clock className="w-3.5 h-3.5 text-slate-400 ml-1" />
                    {timeFilters.map((tf) => (
                        <button
                            key={tf.id}
                            onClick={() => setTimeFilter(tf.id)}
                            className={`px-2 py-1 rounded text-[11px] transition-all cursor-pointer ${timeFilter === tf.id ? 'text-emerald-400 font-medium' : 'text-slate-500 hover:text-slate-300'
                                }`}
                            style={timeFilter === tf.id ? { background: 'rgba(16,185,129,0.1)' } : {}}
                        >
                            {tf.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Event count badge */}
            <div className="absolute bottom-3 left-3 z-20">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg backdrop-blur-sm" style={{ background: 'rgba(15,23,42,0.85)', border: '1px solid #334155' }}>
                    <span className="text-[11px] text-slate-400">{events.length} events</span>
                    <ChevronDown className="w-3 h-3 text-slate-500" />
                </div>
            </div>

            {/* Mapbox token hint */}
            <div className="absolute bottom-3 right-3 z-20">
                <div className="px-3 py-1.5 rounded-lg backdrop-blur-sm" style={{ background: 'rgba(15,23,42,0.85)', border: '1px solid #334155' }}>
                    <span className="text-[10px] text-slate-600">Set VITE_MAPBOX_TOKEN for full map tiles</span>
                </div>
            </div>

            {/* Event Detail Sheet (side drawer) */}
            {selectedEvent && (
                <div className="absolute top-0 right-0 h-full w-96 z-30 animate-slide-in" style={{ background: '#0F172A', borderLeft: '1px solid #334155' }}>
                    <div className="h-full flex flex-col overflow-hidden">
                        <div className="flex items-center justify-between p-4" style={{ borderBottom: '1px solid #1E293B' }}>
                            <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full" style={{ background: layerColor(selectedEvent.layer) }} />
                                <span className="text-xs font-medium text-slate-400 uppercase">{selectedEvent.layer}</span>
                            </div>
                            <button onClick={() => setSelectedEvent(null)} className="p-1 rounded hover:bg-slate-800 cursor-pointer">
                                <X className="w-4 h-4 text-slate-400" />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            <h3 className="text-lg font-bold text-slate-100">{selectedEvent.title}</h3>
                            <div className="flex items-center gap-2">
                                <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: `${severityColor(selectedEvent.severity)}20`, color: severityColor(selectedEvent.severity) }}>
                                    {selectedEvent.severity.toUpperCase()}
                                </span>
                                <span className="text-xs text-slate-500">{formatTimestamp(selectedEvent.created_at)}</span>
                            </div>
                            <p className="text-sm text-slate-300 leading-relaxed">{selectedEvent.description}</p>
                            <div className="text-xs text-slate-500">
                                <span>📍 {selectedEvent.lat.toFixed(4)}, {selectedEvent.lng.toFixed(4)}</span>
                            </div>
                            {selectedEvent.source && (
                                <div className="flex items-center gap-2 text-xs text-slate-400">
                                    <span>Source: {selectedEvent.source}</span>
                                    {selectedEvent.source_url && (
                                        <a href={selectedEvent.source_url} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline flex items-center gap-1">
                                            <ExternalLink className="w-3 h-3" /> View
                                        </a>
                                    )}
                                </div>
                            )}
                        </div>
                        <div className="p-4 flex gap-2" style={{ borderTop: '1px solid #1E293B' }}>
                            <button
                                onClick={() => { sendToAI(selectedEvent.description || selectedEvent.title); setSelectedEvent(null); }}
                                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium text-white cursor-pointer"
                                style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}
                            >
                                <Brain className="w-3.5 h-3.5" /> Send to AI
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
