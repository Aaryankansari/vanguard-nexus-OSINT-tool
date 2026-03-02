import { useRef, useState, useEffect, useMemo } from 'react';
import { useUIStore } from '@/store/uiStore';
import { useMapEvents } from '@/hooks/useIntelligence';
import { layerColor, severityColor, formatTimestamp } from '@/lib/utils';
import type { MapEvent, EventLayer } from '@/types/events';
import {
    Crosshair, Zap, Building2, Users, AlertTriangle,
    X, Plus, Minus, Bookmark, Globe, Target
} from 'lucide-react';
import { useSaveToCase } from '@/hooks/useCases';

const layerConfig: { id: EventLayer; label: string; icon: React.ReactNode }[] = [
    { id: 'conflict', label: 'Conflict events', icon: <Crosshair className="w-3.5 h-3.5" /> },
    { id: 'cyber', label: 'Cyber events', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'infrastructure', label: 'Infrastructure events', icon: <Building2 className="w-3.5 h-3.5" /> },
    { id: 'protest', label: 'Protest/Civil Unrest', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'cbrn', label: 'CBRN Alerts', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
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
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [countries, setCountries] = useState<any>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

    const { mutate: saveToCase } = useSaveToCase();
    const [isSaved, setIsSaved] = useState(false);

    // Fetch GeoJSON Borders
    useEffect(() => {
        fetch('/data/countries.json')
            .then(res => res.json())
            .then(data => setCountries(data))
            .catch(err => console.error('Map: Border Data Failure:', err));
    }, []);

    // Projection: Standard Mercator for Tactical Display
    const project = (lat: number, lng: number, width: number, height: number) => {
        // Clamp latitude to prevent Infinity at poles (Mercator limit ~85.05 deg)
        const clat = Math.max(-85, Math.min(85, lat));
        const x = ((lng + 180) / 360) * width;
        const latRad = (clat * Math.PI) / 180;
        const mercN = Math.log(Math.tan(Math.PI / 4 + latRad / 2));
        const y = height / 2 - (mercN * height) / (2 * Math.PI);
        return { x, y };
    };

    // Inverse Projection (for interaction if needed later)
    // const unproject = (x: number, y: number, width: number, height: number) => { ... }

    const transformPos = (x: number, y: number) => {
        return {
            x: (x * zoom) + pan.x,
            y: (y * zoom) + pan.y
        };
    };

    // Generate Path Data for Countries
    const countryPaths = useMemo(() => {
        if (!countries || !mapContainerRef.current) return [];
        const width = 1000; // Baseline width for paths
        const height = 500; // Baseline height

        return countries.features.map((f: any, idx: number) => {
            if (!f.geometry) return null;

            const renderCoords = (coords: any[]) => {
                return coords.map((ring: any[]) => {
                    const points = ring.map((p: any) => {
                        const { x, y } = project(p[1], p[0], width, height);
                        return `${x},${y}`;
                    });
                    return `M${points.join(' L')}Z`;
                }).join(' ');
            };

            let pathData = '';
            if (f.geometry.type === 'Polygon') {
                pathData = renderCoords(f.geometry.coordinates);
            } else if (f.geometry.type === 'MultiPolygon') {
                pathData = f.geometry.coordinates.map((poly: any) => renderCoords(poly)).join(' ');
            }

            return { id: f.properties?.ISO3166 || idx, path: pathData, name: f.properties?.name };
        }).filter(Boolean);
    }, [countries]);

    const handleWheel = (e: React.WheelEvent) => {
        const delta = -e.deltaY * 0.001;
        const newZoom = Math.max(0.5, Math.min(20, zoom + delta * zoom));

        // Zoom towards mouse
        if (mapContainerRef.current) {
            const rect = mapContainerRef.current.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            const dx = (mouseX - pan.x) / zoom;
            const dy = (mouseY - pan.y) / zoom;

            setPan({
                x: mouseX - dx * newZoom,
                y: mouseY - dy * newZoom
            });
        }

        setZoom(newZoom);
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        if (e.button !== 0) return;
        setIsDragging(true);
        setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging) return;
        setPan({
            x: e.clientX - dragStart.x,
            y: e.clientY - dragStart.y
        });
    };

    const handleMouseUp = () => setIsDragging(false);

    const handleSave = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!selectedEvent) return;
        saveToCase({
            item_type: 'event',
            item_id: selectedEvent.id,
            label: selectedEvent.title,
            notes: `Layer: ${selectedEvent.layer} | Source: ${selectedEvent.source}`,
        }, {
            onSuccess: () => {
                setIsSaved(true);
                setTimeout(() => setIsSaved(false), 2000);
            }
        });
    };

    return (
        <div
            className="relative w-full h-full overflow-hidden bg-[#020617] select-none"
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
        >
            {/* Tactical Grid Background (Static) */}
            <div className="absolute inset-0 pointer-events-none opacity-20">
                <div className="absolute inset-0" style={{
                    backgroundImage: `
                        linear-gradient(rgba(16,185,129,0.05) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(16,185,129,0.05) 1px, transparent 1px)
                    `,
                    backgroundSize: `${40 * zoom}px ${40 * zoom}px`,
                    backgroundPosition: `${pan.x}px ${pan.y}px`
                }} />

                {/* Dynamic Horizon Line */}
                <div className="absolute left-0 right-0 h-px bg-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.2)]" style={{ top: `${pan.y + (250 * zoom)}px` }} />
                <div className="absolute top-0 bottom-0 w-px bg-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.2)]" style={{ left: `${pan.x + (500 * zoom)}px` }} />
            </div>

            <div ref={mapContainerRef} className="absolute inset-0 cursor-grab active:cursor-grabbing">
                {/* Lat/Lng Coordinate Grid (Dynamic) */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.05]">
                    {/* Placeholder for meridian/parallel lines if needed */}
                </svg>

                {/* World Borders SVG */}
                <svg
                    viewBox="0 0 1000 500"
                    className="absolute inset-0 w-full h-full transition-transform duration-75 ease-out"
                    style={{
                        transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                        transformOrigin: '0 0'
                    }}
                >
                    {countryPaths.map((c: any, i: number) => (
                        <path
                            key={i}
                            d={c.path}
                            fill="rgba(16,185,129,0.03)"
                            stroke="rgba(16,185,129,0.2)"
                            strokeWidth={0.5 / zoom}
                            className="hover:fill-[rgba(16,185,129,0.1)] transition-colors duration-300"
                        />
                    ))}
                </svg>

                {/* Event Markers Layer */}
                <div className="absolute inset-0 pointer-events-none">
                    {events.map((evt) => {
                        const { x, y } = project(evt.lat, evt.lng, 1000, 500);
                        const pos = transformPos(x, y);
                        const isSelected = selectedEvent?.id === evt.id;

                        // Filter out points off-screen for performance
                        if (pos.x < -100 || pos.y < -100 || pos.x > 2000 || pos.y > 1000) return null;

                        return (
                            <button
                                key={evt.id}
                                onClick={(e) => { e.stopPropagation(); setSelectedEvent(evt); }}
                                className={`absolute pointer-events-auto transform -translate-x-1/2 -translate-y-1/2 transition-all duration-300 z-10 ${isSelected ? 'scale-150' : 'hover:scale-125'}`}
                                style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
                            >
                                <div className="relative group">
                                    {/* Pulse Effect */}
                                    <div className={`absolute -inset-2 rounded-full opacity-20 animate-ping`} style={{ backgroundColor: layerColor(evt.layer) }} />

                                    {/* Marker Icon */}
                                    <div
                                        className={`w-3 h-3 rounded-sm rotate-45 border border-white/50 backdrop-blur-sm shadow-[0_0_10px_rgba(0,0,0,0.5)] flex items-center justify-center`}
                                        style={{
                                            backgroundColor: layerColor(evt.layer),
                                            boxShadow: `0 0 8px ${layerColor(evt.layer)}`
                                        }}
                                    >
                                        <div className="w-1 h-1 bg-white rounded-full" />
                                    </div>

                                    {/* Minimal Label (Zoom Dependent) */}
                                    {zoom > 3 && !isSelected && (
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 whitespace-nowrap bg-black/80 border border-white/10 px-1.5 py-0.5 rounded text-[8px] text-white/70 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-opacity">
                                            {evt.title.split('(')[0]}
                                        </div>
                                    )}
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Event Details Overlay (Tactical HUD Style) */}
            {selectedEvent && (
                <div className="absolute right-6 top-6 w-80 bg-slate-950/90 backdrop-blur-xl border border-emerald-500/30 rounded-lg shadow-[0_0_40px_rgba(0,0,0,0.5)] p-5 animate-in fade-in slide-in-from-right-4 z-50 overflow-hidden group">
                    {/* Decorative HUD Corners */}
                    <div className="hud-corner hud-corner-tl" />
                    <div className="hud-corner hud-corner-tr" />
                    <div className="hud-corner hud-corner-bl" />
                    <div className="hud-corner hud-corner-br" />

                    {/* Glitch Overlay Effect */}
                    <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-[0.03] bg-[url('https://grainy-gradients.vercel.app/noise.svg')] bg-repeat" />

                    <div className="flex justify-between items-start mb-3">
                        <div
                            className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5"
                            style={{ backgroundColor: `${severityColor(selectedEvent.severity)}20`, color: severityColor(selectedEvent.severity) }}
                        >
                            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: severityColor(selectedEvent.severity) }} />
                            {selectedEvent.severity} Priority
                        </div>
                        <button onClick={() => setSelectedEvent(null)} className="p-1 hover:bg-white/10 rounded-full transition-colors">
                            <X className="w-4 h-4 text-slate-400" />
                        </button>
                    </div>

                    <h3 className="text-emerald-50 font-medium text-lg leading-tight mb-2 selection:bg-emerald-500/30">
                        {selectedEvent.title}
                    </h3>

                    <div className="flex flex-wrap gap-2 mb-4">
                        <div className="px-2 py-1 bg-white/5 rounded border border-white/10 text-[10px] text-slate-400 flex items-center gap-1.5 uppercase tracking-tight">
                            {layerConfig.find(l => l.id === selectedEvent.layer)?.icon}
                            {selectedEvent.layer}
                        </div>
                        <div className="px-2 py-1 bg-white/5 rounded border border-white/10 text-[10px] text-slate-400 flex items-center gap-1.5 uppercase tracking-tight font-mono">
                            <Globe className="w-3 h-3" />
                            {selectedEvent.lat.toFixed(4)}, {selectedEvent.lng.toFixed(4)}
                        </div>
                    </div>

                    <p className="text-slate-300 text-sm mb-4 leading-relaxed line-clamp-4 bg-slate-900/50 p-2 rounded italic border-l-2 border-emerald-500/30">
                        "{selectedEvent.description}"
                    </p>

                    <div className="grid grid-cols-2 gap-3 mb-4">
                        <div>
                            <div className="text-[10px] text-slate-500 uppercase font-bold mb-1">Source Node</div>
                            <div className="text-xs text-emerald-400/80 font-mono truncate">{selectedEvent.source || 'Unknown'}</div>
                        </div>
                        <div>
                            <div className="text-[10px] text-slate-500 uppercase font-bold mb-1">Observation Time</div>
                            <div className="text-xs text-slate-300 font-mono">{formatTimestamp(selectedEvent.created_at)}</div>
                        </div>
                    </div>

                    <div className="flex gap-2 pt-2 border-t border-white/5">
                        <button
                            onClick={() => sendToAI(`Analyze this tactical event: ${selectedEvent.title}. Context: ${selectedEvent.description}. Location: ${selectedEvent.lat}, ${selectedEvent.lng}.`)}
                            className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded text-xs font-bold transition-all shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2"
                        >
                            <Zap className="w-3.5 h-3.5" />
                            AI Synthesis
                        </button>
                        <button
                            onClick={handleSave}
                            disabled={isSaved}
                            className={`p-2 rounded border transition-all flex items-center justify-center gap-2 text-xs font-medium ${isSaved
                                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                                : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:border-white/20'
                                }`}
                        >
                            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                            {isSaved ? 'Secured' : ''}
                        </button>
                    </div>
                </div>
            )}

            {/* Map Controls (Tactical Style) */}
            <div className="absolute left-6 bottom-8 flex flex-col gap-3 z-30">
                <div className="flex flex-col bg-slate-950/90 border border-white/10 rounded overflow-hidden shadow-2xl backdrop-blur-md">
                    <button
                        onClick={() => {
                            const newZoom = Math.min(20, zoom + 0.5);
                            setZoom(newZoom);
                        }}
                        className="p-3 hover:bg-emerald-500/20 text-slate-400 hover:text-emerald-400 transition-all border-b border-white/5"
                    >
                        <Plus className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => {
                            const newZoom = Math.max(0.5, zoom - 0.5);
                            setZoom(newZoom);
                        }}
                        className="p-3 hover:bg-emerald-500/20 text-slate-400 hover:text-emerald-400 transition-all"
                    >
                        <Minus className="w-4 h-4" />
                    </button>
                </div>
                <button
                    onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
                    className="p-3 bg-slate-950/90 border border-white/10 rounded shadow-2xl backdrop-blur-md text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/20 transition-all"
                >
                    <Globe className="w-4 h-4" />
                </button>
            </div>

            {/* Layer Legend & Projection Stats */}
            <div className="absolute right-6 bottom-8 flex flex-col items-end gap-3 z-30 pointer-events-none">
                <div className="bg-slate-950/90 border border-white/10 rounded px-3 py-2 shadow-2xl backdrop-blur-md text-[10px] font-mono flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-4 text-emerald-500/70 uppercase">
                        <span>Grid Status</span>
                        <span className="flex items-center gap-1.5"><div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse" /> Nominal</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-slate-500">
                        <span>Zoom Lvl</span>
                        <span>{(zoom * 100).toFixed(0)}%</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-slate-500">
                        <span>Signals</span>
                        <span>{events.length} Active</span>
                    </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 max-w-sm pointer-events-auto">
                    {layerConfig.map((layer) => {
                        const isActive = activeLayers.includes(layer.id);
                        return (
                            <button
                                key={layer.id}
                                onClick={() => toggleLayer(layer.id)}
                                className={`flex items-center gap-2 px-2.5 py-1.5 rounded text-[10px] font-bold uppercase transition-all border ${isActive
                                    ? 'bg-slate-900 border-emerald-500/50 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.15)]'
                                    : 'bg-slate-950/80 border-white/10 text-slate-500 hover:text-slate-300'
                                    }`}
                            >
                                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: layerColor(layer.id), opacity: isActive ? 1 : 0.3 }} />
                                {layer.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Time Filter Overlay */}
            <div className="absolute left-1/2 bottom-8 -translate-x-1/2 flex items-center bg-slate-950/90 border border-white/10 rounded-full px-1 py-1 shadow-2xl backdrop-blur-md z-30">
                {timeFilters.map((f) => (
                    <button
                        key={f.id}
                        onClick={() => setTimeFilter(f.id)}
                        className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase transition-all ${timeFilter === f.id
                            ? 'bg-emerald-600 text-white shadow-lg'
                            : 'text-slate-500 hover:text-slate-300'
                            }`}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            {/* Crosshair Cursor Overlay */}
            <div className="absolute inset-0 pointer-events-none opacity-10">
                <div className="absolute left-1/2 top-0 bottom-0 w-px bg-emerald-500" />
                <div className="absolute top-1/2 left-0 right-0 h-px bg-emerald-500" />
            </div>
        </div>
    );
}
