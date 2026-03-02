import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabaseClient';
import { useState } from 'react';
import {
    Shield, Database, Radio, Map, Users, Brain, Activity,
    Plus, Trash2, Edit3, ArrowLeft, RefreshCw, CheckCircle2,
    XCircle, Clock, AlertTriangle, ExternalLink
} from 'lucide-react';
import type { VaultResource } from '@/types/vault';
import type { PulseItem } from '@/types/pulse';
import type { MapEvent } from '@/types/events';
import { severityColor, formatTimestamp, API_BASE } from '@/lib/utils';

type AdminTab = 'vault' | 'pulse' | 'map' | 'users' | 'ai' | 'health';

export default function AdminPanel() {
    const [activeTab, setActiveTab] = useState<AdminTab>('vault');
    const navigate = useNavigate();

    const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
        { id: 'vault', label: 'Vault Manager', icon: <Database className="w-4 h-4" /> },
        { id: 'pulse', label: 'Pulse Manager', icon: <Radio className="w-4 h-4" /> },
        { id: 'map', label: 'Map Manager', icon: <Map className="w-4 h-4" /> },
        { id: 'users', label: 'User Manager', icon: <Users className="w-4 h-4" /> },
        { id: 'ai', label: 'AI Settings', icon: <Brain className="w-4 h-4" /> },
        { id: 'health', label: 'System Health', icon: <Activity className="w-4 h-4" /> },
    ];

    return (
        <div className="min-h-screen" style={{ background: '#020617' }}>
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-3" style={{ background: '#0F172A', borderBottom: '1px solid #334155' }}>
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate('/')} className="p-2 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer" style={{ border: '1px solid #334155' }}>
                        <ArrowLeft className="w-4 h-4 text-slate-400" />
                    </button>
                    <Shield className="w-5 h-5 text-emerald-500" />
                    <h1 className="text-lg font-bold text-slate-100 tracking-tight">Admin Panel</h1>
                    <span className="text-xs px-2 py-0.5 rounded-full text-emerald-400" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}>
                        v2.0
                    </span>
                </div>
            </div>

            <div className="flex">
                {/* Sidebar */}
                <div className="w-56 flex-shrink-0 py-4 px-3 space-y-1" style={{ background: '#0F172A', borderRight: '1px solid #334155', minHeight: 'calc(100vh - 52px)' }}>
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all cursor-pointer ${activeTab === tab.id
                                ? 'text-emerald-400 font-medium'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                                }`}
                            style={activeTab === tab.id ? { background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.15)' } : {}}
                        >
                            {tab.icon}
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div className="flex-1 p-6 overflow-auto" style={{ maxHeight: 'calc(100vh - 52px)' }}>
                    {activeTab === 'vault' && <VaultManager />}
                    {activeTab === 'pulse' && <PulseManager />}
                    {activeTab === 'map' && <MapManager />}
                    {activeTab === 'users' && <UserManager />}
                    {activeTab === 'ai' && <AISettings />}
                    {activeTab === 'health' && <SystemHealth />}
                </div>
            </div>
        </div>
    );
}

// ── Vault Manager ──────────────────────────────────────────
function VaultManager() {
    const qc = useQueryClient();
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState({ title: '', description: '', url: '', category: 'tools', source_type: 'Website', threat_tags: [] as string[] });

    const { data: resources = [], isLoading } = useQuery({
        queryKey: ['admin-vault'],
        queryFn: async () => {
            const { data } = await supabase.from('vault_resources').select('*').order('created_at', { ascending: false });
            return (data || []) as VaultResource[];
        },
    });

    const saveMutation = useMutation({
        mutationFn: async (resource: typeof form & { id?: string }) => {
            if (resource.id) {
                const { error } = await supabase.from('vault_resources').update(resource).eq('id', resource.id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('vault_resources').insert(resource);
                if (error) throw error;
            }
        },
        onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-vault'] }); setShowForm(false); setEditingId(null); resetForm(); },
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: string) => {
            const { error } = await supabase.from('vault_resources').update({ archived: true }).eq('id', id);
            if (error) throw error;
        },
        onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-vault'] }),
    });

    const resetForm = () => setForm({ title: '', description: '', url: '', category: 'tools', source_type: 'Website', threat_tags: [] });

    const triggerHealthCheck = async () => {
        try {
            await fetch(`${API_BASE}/admin/link-health/trigger`, {
                method: 'POST',
            });
        } catch { /* ignore */ }
    };

    const deadCount = resources.filter(r => r.link_status === 'dead').length;

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <h2 className="text-xl font-bold text-slate-100">Vault Resources</h2>
                    {deadCount > 0 && (
                        <span className="flex items-center gap-1 text-xs px-2 py-1 rounded-full text-red-400" style={{ background: 'rgba(239,68,68,0.1)' }}>
                            <XCircle className="w-3 h-3" /> {deadCount} dead links
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={triggerHealthCheck} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer" style={{ background: '#1E293B', border: '1px solid #334155' }}>
                        <RefreshCw className="w-3.5 h-3.5" /> Check Links
                    </button>
                    <button onClick={() => { setShowForm(true); setEditingId(null); resetForm(); }} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-white font-medium transition-colors cursor-pointer" style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}>
                        <Plus className="w-3.5 h-3.5" /> Add Resource
                    </button>
                </div>
            </div>

            {showForm && (
                <div className="rounded-xl p-4 space-y-3 animate-fade-in" style={{ background: '#1E293B', border: '1px solid #334155' }}>
                    <div className="grid grid-cols-2 gap-3">
                        <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title" className="px-3 py-2 rounded-lg text-sm text-slate-200 outline-none" style={{ background: '#0F172A', border: '1px solid #334155' }} />
                        <input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="URL" className="px-3 py-2 rounded-lg text-sm text-slate-200 outline-none" style={{ background: '#0F172A', border: '1px solid #334155' }} />
                    </div>
                    <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Description" rows={2} className="w-full px-3 py-2 rounded-lg text-sm text-slate-200 outline-none resize-none" style={{ background: '#0F172A', border: '1px solid #334155' }} />
                    <div className="grid grid-cols-3 gap-3">
                        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-2 rounded-lg text-sm text-slate-200 outline-none cursor-pointer" style={{ background: '#0F172A', border: '1px solid #334155' }}>
                            <option value="tools">Tools</option>
                            <option value="datasets">Datasets</option>
                            <option value="papers">Papers</option>
                            <option value="tactics">Tactics</option>
                        </select>
                        <select value={form.source_type} onChange={(e) => setForm({ ...form, source_type: e.target.value })} className="px-3 py-2 rounded-lg text-sm text-slate-200 outline-none cursor-pointer" style={{ background: '#0F172A', border: '1px solid #334155' }}>
                            <option value="Website">Website</option>
                            <option value="PDF">PDF</option>
                            <option value="API">API</option>
                            <option value="Database">Database</option>
                            <option value="Repository">Repository</option>
                        </select>
                        <div className="flex gap-2">
                            <button onClick={() => saveMutation.mutate(editingId ? { ...form, id: editingId } : form)} className="flex-1 px-3 py-2 rounded-lg text-xs text-white font-medium cursor-pointer" style={{ background: '#10B981' }}>Save</button>
                            <button onClick={() => { setShowForm(false); setEditingId(null); }} className="px-3 py-2 rounded-lg text-xs text-slate-400 cursor-pointer" style={{ background: '#0F172A', border: '1px solid #334155' }}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}

            {isLoading ? (
                <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="skeleton h-14 w-full rounded-lg" />)}</div>
            ) : (
                <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #334155' }}>
                    <table className="w-full text-sm">
                        <thead>
                            <tr style={{ background: '#1E293B' }}>
                                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400 uppercase tracking-wider">Resource</th>
                                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400 uppercase tracking-wider">Category</th>
                                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400 uppercase tracking-wider">Status</th>
                                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400 uppercase tracking-wider">Checked</th>
                                <th className="text-right px-4 py-3 text-xs font-medium text-slate-400 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {resources.filter(r => !r.archived).map((r) => (
                                <tr key={r.id} className="hover:bg-slate-800/30 transition-colors" style={{ borderTop: '1px solid #1E293B' }}>
                                    <td className="px-4 py-3">
                                        <div className="font-medium text-slate-200">{r.title}</div>
                                        <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                            <ExternalLink className="w-3 h-3" /> {r.url?.slice(0, 50)}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="text-xs px-2 py-0.5 rounded-full text-slate-300" style={{ background: '#334155' }}>{r.category}</span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={`flex items-center gap-1 text-xs ${r.link_status === 'active' ? 'text-emerald-400' : r.link_status === 'dead' ? 'text-red-400' : 'text-slate-500'}`}>
                                            {r.link_status === 'active' ? <CheckCircle2 className="w-3 h-3" /> : r.link_status === 'dead' ? <XCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                            {r.link_status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-xs text-slate-500">{r.last_checked_at ? formatTimestamp(r.last_checked_at) : 'Never'}</td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="flex items-center justify-end gap-1">
                                            <button onClick={() => { setForm({ title: r.title, description: r.description, url: r.url, category: r.category, source_type: r.source_type, threat_tags: r.threat_tags }); setEditingId(r.id); setShowForm(true); }} className="p-1.5 rounded hover:bg-slate-700 transition-colors cursor-pointer">
                                                <Edit3 className="w-3.5 h-3.5 text-slate-400" />
                                            </button>
                                            <button onClick={() => deleteMutation.mutate(r.id)} className="p-1.5 rounded hover:bg-red-900/30 transition-colors cursor-pointer">
                                                <Trash2 className="w-3.5 h-3.5 text-red-400" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

// ── Pulse Manager ──────────────────────────────────────────
function PulseManager() {
    const qc = useQueryClient();
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ title: '', content: '', source_name: '', source_url: '', severity: 'medium', lat: '', lng: '' });

    const { data: items = [], isLoading } = useQuery({
        queryKey: ['admin-pulse'],
        queryFn: async () => {
            const { data } = await supabase.from('pulse_items').select('*').eq('archived', false).order('created_at', { ascending: false });
            return (data || []) as PulseItem[];
        },
    });

    const saveMutation = useMutation({
        mutationFn: async (item: Record<string, unknown>) => {
            const payload = {
                ...item,
                lat: item.lat && String(item.lat).trim() ? parseFloat(String(item.lat)) : null,
                lng: item.lng && String(item.lng).trim() ? parseFloat(String(item.lng)) : null,
            };
            const { error } = await supabase.from('pulse_items').insert(payload);
            if (error) throw error;
        },
        onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-pulse'] }); setShowForm(false); resetForm(); },
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: string) => {
            const { error } = await supabase.from('pulse_items').update({ archived: true }).eq('id', id);
            if (error) throw error;
        },
        onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-pulse'] }),
    });

    const resetForm = () => setForm({ title: '', content: '', source_name: '', source_url: '', severity: 'medium', lat: '', lng: '' });

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-100">Pulse Feed Items</h2>
                <button onClick={() => { setShowForm(true); resetForm(); }} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-white font-medium cursor-pointer" style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}>
                    <Plus className="w-3.5 h-3.5" /> New Item
                </button>
            </div>

            {showForm && (
                <div className="rounded-xl p-4 space-y-3 animate-fade-in" style={{ background: '#1E293B', border: '1px solid #334155' }}>
                    <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Headline" className="w-full px-3 py-2 rounded-lg text-sm text-slate-200 outline-none" style={{ background: '#0F172A', border: '1px solid #334155' }} />
                    <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Full content" rows={3} className="w-full px-3 py-2 rounded-lg text-sm text-slate-200 outline-none resize-none" style={{ background: '#0F172A', border: '1px solid #334155' }} />
                    <div className="grid grid-cols-4 gap-3">
                        <input value={form.source_name} onChange={(e) => setForm({ ...form, source_name: e.target.value })} placeholder="Source name" className="px-3 py-2 rounded-lg text-sm text-slate-200 outline-none" style={{ background: '#0F172A', border: '1px solid #334155' }} />
                        <input value={form.source_url} onChange={(e) => setForm({ ...form, source_url: e.target.value })} placeholder="Source URL" className="px-3 py-2 rounded-lg text-sm text-slate-200 outline-none" style={{ background: '#0F172A', border: '1px solid #334155' }} />
                        <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} className="px-3 py-2 rounded-lg text-sm text-slate-200 outline-none cursor-pointer" style={{ background: '#0F172A', border: '1px solid #334155' }}>
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="critical">Critical</option>
                        </select>
                        <div className="flex gap-2">
                            <input value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} placeholder="Lat" className="w-1/2 px-2 py-2 rounded-lg text-sm text-slate-200 outline-none" style={{ background: '#0F172A', border: '1px solid #334155' }} />
                            <input value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} placeholder="Lng" className="w-1/2 px-2 py-2 rounded-lg text-sm text-slate-200 outline-none" style={{ background: '#0F172A', border: '1px solid #334155' }} />
                        </div>
                    </div>
                    <div className="flex gap-2 justify-end">
                        <button onClick={() => setShowForm(false)} className="px-3 py-2 rounded-lg text-xs text-slate-400 cursor-pointer" style={{ background: '#0F172A', border: '1px solid #334155' }}>Cancel</button>
                        <button onClick={() => saveMutation.mutate(form)} className="px-4 py-2 rounded-lg text-xs text-white font-medium cursor-pointer" style={{ background: '#10B981' }}>Publish Item</button>
                    </div>
                </div>
            )}

            {isLoading ? (
                <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="skeleton h-14 w-full rounded-lg" />)}</div>
            ) : (
                <div className="space-y-2">
                    {items.map((item) => (
                        <div key={item.id} className="flex items-start justify-between p-3 rounded-lg hover:bg-slate-800/30 transition-colors" style={{ background: '#1E293B', border: '1px solid #334155' }}>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="w-2 h-2 rounded-full" style={{ background: severityColor(item.severity) }} />
                                    <span className="text-sm font-medium text-slate-200">{item.title}</span>
                                    <span className="text-xs text-slate-500">{item.source_name}</span>
                                </div>
                                <p className="text-xs text-slate-400 truncate">{item.content?.slice(0, 120)}</p>
                            </div>
                            <button onClick={() => deleteMutation.mutate(item.id)} className="p-1.5 rounded hover:bg-red-900/30 transition-colors ml-2 cursor-pointer">
                                <Trash2 className="w-3.5 h-3.5 text-red-400" />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ── Map Manager ────────────────────────────────────────────
function MapManager() {
    const qc = useQueryClient();
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ title: '', description: '', layer: 'conflict', severity: 'medium', lat: '', lng: '', source: '', source_url: '' });

    const { data: events = [], isLoading } = useQuery({
        queryKey: ['admin-map'],
        queryFn: async () => {
            const { data } = await supabase.from('map_events').select('*').eq('archived', false).order('created_at', { ascending: false });
            return (data || []) as MapEvent[];
        },
    });

    const saveMutation = useMutation({
        mutationFn: async (event: Record<string, unknown>) => {
            const payload = { ...event, lat: parseFloat(String(event.lat)), lng: parseFloat(String(event.lng)) };
            const { error } = await supabase.from('map_events').insert(payload);
            if (error) throw error;
        },
        onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-map'] }); setShowForm(false); },
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: string) => {
            const { error } = await supabase.from('map_events').update({ archived: true }).eq('id', id);
            if (error) throw error;
        },
        onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-map'] }),
    });

    const layerStats = ['conflict', 'cyber', 'infrastructure', 'protest', 'cbrn'].map(l => ({
        layer: l,
        count: events.filter(e => e.layer === l).length,
    }));

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-100">Map Events</h2>
                <button onClick={() => setShowForm(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-white font-medium cursor-pointer" style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}>
                    <Plus className="w-3.5 h-3.5" /> Add Event
                </button>
            </div>

            {/* Layer stats */}
            <div className="grid grid-cols-5 gap-3">
                {layerStats.map((s) => (
                    <div key={s.layer} className="p-3 rounded-lg text-center" style={{ background: '#1E293B', border: '1px solid #334155' }}>
                        <div className="text-lg font-bold text-slate-100">{s.count}</div>
                        <div className="text-xs text-slate-400 capitalize">{s.layer}</div>
                    </div>
                ))}
            </div>

            {showForm && (
                <div className="rounded-xl p-4 space-y-3 animate-fade-in" style={{ background: '#1E293B', border: '1px solid #334155' }}>
                    <div className="grid grid-cols-2 gap-3">
                        <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Event title" className="px-3 py-2 rounded-lg text-sm text-slate-200 outline-none" style={{ background: '#0F172A', border: '1px solid #334155' }} />
                        <div className="flex gap-2">
                            <input value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} placeholder="Latitude" className="flex-1 px-3 py-2 rounded-lg text-sm text-slate-200 outline-none" style={{ background: '#0F172A', border: '1px solid #334155' }} />
                            <input value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} placeholder="Longitude" className="flex-1 px-3 py-2 rounded-lg text-sm text-slate-200 outline-none" style={{ background: '#0F172A', border: '1px solid #334155' }} />
                        </div>
                    </div>
                    <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Event description" rows={2} className="w-full px-3 py-2 rounded-lg text-sm text-slate-200 outline-none resize-none" style={{ background: '#0F172A', border: '1px solid #334155' }} />
                    <div className="grid grid-cols-4 gap-3">
                        <select value={form.layer} onChange={(e) => setForm({ ...form, layer: e.target.value })} className="px-3 py-2 rounded-lg text-sm text-slate-200 outline-none cursor-pointer" style={{ background: '#0F172A', border: '1px solid #334155' }}>
                            <option value="conflict">Conflict</option>
                            <option value="cyber">Cyber</option>
                            <option value="infrastructure">Infrastructure</option>
                            <option value="protest">Protest</option>
                            <option value="cbrn">CBRN</option>
                        </select>
                        <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} className="px-3 py-2 rounded-lg text-sm text-slate-200 outline-none cursor-pointer" style={{ background: '#0F172A', border: '1px solid #334155' }}>
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="critical">Critical</option>
                        </select>
                        <input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="Source" className="px-3 py-2 rounded-lg text-sm text-slate-200 outline-none" style={{ background: '#0F172A', border: '1px solid #334155' }} />
                        <div className="flex gap-2">
                            <button onClick={() => setShowForm(false)} className="px-3 py-2 rounded-lg text-xs text-slate-400 cursor-pointer" style={{ background: '#0F172A', border: '1px solid #334155' }}>Cancel</button>
                            <button onClick={() => saveMutation.mutate(form)} className="flex-1 px-3 py-2 rounded-lg text-xs text-white font-medium cursor-pointer" style={{ background: '#10B981' }}>Save</button>
                        </div>
                    </div>
                </div>
            )}

            {isLoading ? (
                <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="skeleton h-14 w-full rounded-lg" />)}</div>
            ) : (
                <div className="space-y-2">
                    {events.map((evt) => (
                        <div key={evt.id} className="flex items-start justify-between p-3 rounded-lg hover:bg-slate-800/30 transition-colors" style={{ background: '#1E293B', border: '1px solid #334155' }}>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="w-2 h-2 rounded-full" style={{ background: severityColor(evt.severity) }} />
                                    <span className="text-sm font-medium text-slate-200">{evt.title}</span>
                                    <span className="text-xs px-1.5 py-0.5 rounded text-slate-400 capitalize" style={{ background: '#334155' }}>{evt.layer}</span>
                                </div>
                                <p className="text-xs text-slate-500">{evt.lat.toFixed(2)}, {evt.lng.toFixed(2)} — {formatTimestamp(evt.created_at)}</p>
                            </div>
                            <button onClick={() => deleteMutation.mutate(evt.id)} className="p-1.5 rounded hover:bg-red-900/30 transition-colors ml-2 cursor-pointer">
                                <Trash2 className="w-3.5 h-3.5 text-red-400" />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ── User Manager ───────────────────────────────────────────
function UserManager() {
    const { data: users = [], isLoading } = useQuery({
        queryKey: ['admin-users'],
        queryFn: async () => {
            const { data } = await supabase.from('admin_users').select('*').order('created_at', { ascending: false });
            return data || [];
        },
    });

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-100">Admin Users</h2>
                <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    <span className="text-xs text-slate-400">User creation requires Supabase Auth</span>
                </div>
            </div>
            {isLoading ? (
                <div className="space-y-2">{[...Array(3)].map((_, i) => <div key={i} className="skeleton h-14 w-full rounded-lg" />)}</div>
            ) : (
                <div className="rounded-xl overflow-hidden" style={{ border: '1px solid #334155' }}>
                    <table className="w-full text-sm">
                        <thead>
                            <tr style={{ background: '#1E293B' }}>
                                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400 uppercase">Email</th>
                                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400 uppercase">Name</th>
                                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400 uppercase">Status</th>
                                <th className="text-left px-4 py-3 text-xs font-medium text-slate-400 uppercase">Last Login</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((u: Record<string, unknown>) => (
                                <tr key={u.id as string} style={{ borderTop: '1px solid #1E293B' }}>
                                    <td className="px-4 py-3 text-slate-200">{u.email as string}</td>
                                    <td className="px-4 py-3 text-slate-300">{u.display_name as string || '—'}</td>
                                    <td className="px-4 py-3">
                                        <span className={`text-xs ${u.is_active ? 'text-emerald-400' : 'text-red-400'}`}>{u.is_active ? 'Active' : 'Deactivated'}</span>
                                    </td>
                                    <td className="px-4 py-3 text-xs text-slate-500">{u.last_login_at ? formatTimestamp(u.last_login_at as string) : 'Never'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

// ── AI Settings ────────────────────────────────────────────
function AISettings() {
    const [models, setModels] = useState<{ name: string }[]>([]);
    const [selectedModel, setSelectedModel] = useState('');
    const [ollamaStatus, setOllamaStatus] = useState<'checking' | 'connected' | 'error'>('checking');

    const fetchModels = async () => {
        try {
            const res = await fetch(`${API_BASE}/ai/models`);
            if (res.ok) {
                const data = await res.json();
                setModels(data.models || []);
                setOllamaStatus('connected');
            } else {
                setOllamaStatus('error');
            }
        } catch {
            setOllamaStatus('error');
        }
    };

    useState(() => { fetchModels(); });

    return (
        <div className="space-y-6">
            <h2 className="text-xl font-bold text-slate-100">AI Settings</h2>

            {/* Ollama Status */}
            <div className="p-4 rounded-xl" style={{ background: '#1E293B', border: '1px solid #334155' }}>
                <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-slate-300">Ollama Connection</span>
                    <span className={`flex items-center gap-1.5 text-xs ${ollamaStatus === 'connected' ? 'text-emerald-400' : ollamaStatus === 'error' ? 'text-red-400' : 'text-slate-400'}`}>
                        <span className={`w-2 h-2 rounded-full ${ollamaStatus === 'connected' ? 'bg-emerald-400' : ollamaStatus === 'error' ? 'bg-red-400' : 'bg-slate-400'}`} />
                        {ollamaStatus === 'connected' ? 'Connected' : ollamaStatus === 'error' ? 'Disconnected' : 'Checking...'}
                    </span>
                </div>
                <p className="text-xs text-slate-500">All AI inference is local via Ollama. No data is sent externally.</p>
            </div>

            {/* Model Selection */}
            <div className="p-4 rounded-xl" style={{ background: '#1E293B', border: '1px solid #334155' }}>
                <h3 className="text-sm font-medium text-slate-300 mb-3">Active Model</h3>
                <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm text-slate-200 outline-none cursor-pointer"
                    style={{ background: '#0F172A', border: '1px solid #334155' }}
                >
                    <option value="">Select model...</option>
                    {models.map((m) => <option key={m.name} value={m.name}>{m.name}</option>)}
                </select>
                <div className="mt-3 flex items-center gap-2">
                    <button onClick={fetchModels} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer" style={{ background: '#0F172A', border: '1px solid #334155' }}>
                        <RefreshCw className="w-3 h-3" /> Refresh Models
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── System Health ──────────────────────────────────────────
function SystemHealth() {
    const { data: health, isLoading } = useQuery({
        queryKey: ['system-health'],
        queryFn: async () => {
            try {
                const res = await fetch(`${API_BASE}/health`);
                if (res.ok) return await res.json();
            } catch { /* ignore */ }
            return null;
        },
        refetchInterval: 30000,
    });

    const checks = [
        { label: 'Database', status: health?.database || 'checking', icon: <Database className="w-4 h-4" /> },
        { label: 'Ollama', status: health?.ollama || 'checking', icon: <Brain className="w-4 h-4" /> },
        { label: 'Backend', status: health ? 'connected' : 'checking', icon: <Activity className="w-4 h-4" /> },
    ];

    return (
        <div className="space-y-6">
            <h2 className="text-xl font-bold text-slate-100">System Health</h2>

            {isLoading ? (
                <div className="grid grid-cols-3 gap-4">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-24 rounded-xl" />)}</div>
            ) : (
                <>
                    <div className="grid grid-cols-3 gap-4">
                        {checks.map((c) => (
                            <div key={c.label} className="p-4 rounded-xl" style={{ background: '#1E293B', border: '1px solid #334155' }}>
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-slate-400">{c.icon}</span>
                                    <span className={`w-2.5 h-2.5 rounded-full ${c.status === 'connected' ? 'bg-emerald-400' : c.status === 'error' ? 'bg-red-400' : 'bg-amber-400 animate-pulse'}`} />
                                </div>
                                <div className="text-sm font-medium text-slate-200">{c.label}</div>
                                <div className={`text-xs ${c.status === 'connected' ? 'text-emerald-400' : 'text-slate-500'}`}>{c.status}</div>
                            </div>
                        ))}
                    </div>

                    {/* Metrics */}
                    <div className="grid grid-cols-4 gap-4">
                        {[
                            { label: 'Total Resources', value: health?.total_resources || 0 },
                            { label: 'Dead Links', value: health?.dead_link_count || 0, color: (health?.dead_link_count || 0) > 0 ? '#EF4444' : undefined },
                            { label: 'Map Events', value: health?.total_events || 0 },
                            { label: 'Pulse Items', value: health?.total_pulse_items || 0 },
                        ].map((m) => (
                            <div key={m.label} className="p-4 rounded-xl" style={{ background: '#1E293B', border: '1px solid #334155' }}>
                                <div className="text-2xl font-bold" style={{ color: m.color || '#E2E8F0' }}>{m.value}</div>
                                <div className="text-xs text-slate-400 mt-1">{m.label}</div>
                            </div>
                        ))}
                    </div>

                    {/* Cron Status */}
                    <div className="p-4 rounded-xl" style={{ background: '#1E293B', border: '1px solid #334155' }}>
                        <h3 className="text-sm font-medium text-slate-300 mb-3">Cron Jobs</h3>
                        <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-slate-400">Link Health Monitor</span>
                                <span className="text-xs text-slate-500">{health?.cron_link_health_last_run ? formatTimestamp(health.cron_link_health_last_run) : 'Never run'}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-slate-400">Event Expiry</span>
                                <span className="text-xs text-slate-500">{health?.cron_event_expiry_last_run ? formatTimestamp(health.cron_event_expiry_last_run) : 'Never run'}</span>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
