import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabaseClient';
import { useState } from 'react';
import {
    Shield, Database, Radio, Map, Users, Brain, Activity,
    Plus, Trash2, Edit3, ArrowLeft, RefreshCw, CheckCircle2,
    XCircle, Clock, AlertTriangle, ExternalLink, Filter, MoreHorizontal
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
        <div className="min-h-screen bg-[#020617] text-slate-200">
            {/* Tactical Top Bar */}
            <div className="flex items-center justify-between px-6 py-4 bg-[#0F172A]/80 backdrop-blur-xl border-b border-slate-800/50 z-50">
                <div className="flex items-center gap-6">
                    <button
                        onClick={() => navigate('/')}
                        className="group flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white hover:border-slate-700 transition-all cursor-pointer"
                    >
                        <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
                        Return to Dashboard
                    </button>

                    <div className="h-6 w-[1px] bg-slate-800" />

                    <div className="flex items-center gap-3">
                        <Shield className="w-6 h-6 text-emerald-500 filter drop-shadow-[0_0_8px_rgba(16,185,129,0.3)]" />
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black tracking-[0.2em] text-white leading-none uppercase">Admin Command</span>
                            <span className="text-[9px] font-bold tracking-[0.2em] text-emerald-500/70 leading-none mt-1 uppercase underline decoration-emerald-500/20">Authorized Terminal v2.0</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex overflow-hidden h-[calc(100vh-65px)]">
                {/* Sidebar Manager Selection */}
                <div className="w-64 flex-shrink-0 bg-[#0F172A]/50 border-r border-slate-800/50 p-4 space-y-2 overflow-y-auto">
                    <div className="px-2 mb-4">
                        <span className="text-[9px] font-black text-slate-600 uppercase tracking-[0.2em]">Management Layers</span>
                    </div>
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all cursor-pointer border ${activeTab === tab.id
                                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.1)]'
                                    : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5'
                                }`}
                        >
                            <div className={activeTab === tab.id ? 'text-emerald-500' : 'text-slate-600'}>
                                {tab.icon}
                            </div>
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto bg-[#020617] scrollbar-thin">
                    <div className="max-w-6xl mx-auto p-8 animate-fade-in">
                        {activeTab === 'vault' && <VaultManager />}
                        {activeTab === 'pulse' && <PulseManager />}
                        {activeTab === 'map' && <MapManager />}
                        {activeTab === 'users' && <UserManager />}
                        {activeTab === 'ai' && <AISettings />}
                        {activeTab === 'health' && <SystemHealth />}
                    </div>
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
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-black text-white uppercase tracking-tight mb-2">Internal Assets</h2>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Repository management for tools, tactics, and datasets</p>
                </div>
                <div className="flex items-center gap-3">
                    {deadCount > 0 && (
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_#ef4444]" />
                            <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">{deadCount} Inactive Links</span>
                        </div>
                    )}
                    <button
                        onClick={triggerHealthCheck}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-white hover:border-slate-600 transition-all cursor-pointer"
                    >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Link Integrity Scan
                    </button>
                    <button
                        onClick={() => { setShowForm(true); setEditingId(null); resetForm(); }}
                        className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest hover:bg-emerald-400 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        Add Resource
                    </button>
                </div>
            </div>

            {showForm && (
                <div className="tactical-panel rounded-2xl p-6 border border-slate-800/50 space-y-4 animate-fade-in shadow-2xl">
                    <div className="flex items-center gap-2 mb-2">
                        <Edit3 className="w-4 h-4 text-emerald-500" />
                        <span className="text-[10px] font-black text-white uppercase tracking-widest">{editingId ? 'Edit Entry' : 'Manual Entry: New Resource'}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-1">Asset Title</label>
                            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Maltego Toolkit" className="w-full px-4 py-3 rounded-xl bg-[#020617] border border-slate-800 text-sm text-slate-200 outline-none focus:border-emerald-500/30 focus:ring-1 focus:ring-emerald-500/20 transition-all shadow-inner" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-1">Source Destination (URL)</label>
                            <input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://..." className="w-full px-4 py-3 rounded-xl bg-[#020617] border border-slate-800 text-sm text-slate-200 outline-none focus:border-emerald-500/30 focus:ring-1 focus:ring-emerald-500/20 transition-all shadow-inner" />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-1">Brief Intelligence Description</label>
                        <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Technical summary of the asset and its primary OSINT application..." rows={2} className="w-full px-4 py-3 rounded-xl bg-[#020617] border border-slate-800 text-sm text-slate-200 outline-none resize-none focus:border-emerald-500/30 focus:ring-1 focus:ring-emerald-500/20 transition-all shadow-inner" />
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-1">Archive Category</label>
                            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-[#020617] border border-slate-800 text-sm text-slate-200 outline-none cursor-pointer focus:border-emerald-500/30 transition-all">
                                <option value="tools">Tools</option>
                                <option value="datasets">Datasets</option>
                                <option value="papers">Papers</option>
                                <option value="tactics">Tactics</option>
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-1">Format/Origin</label>
                            <select value={form.source_type} onChange={(e) => setForm({ ...form, source_type: e.target.value })} className="w-full px-4 py-3 rounded-xl bg-[#020617] border border-slate-800 text-sm text-slate-200 outline-none cursor-pointer focus:border-emerald-500/30 transition-all">
                                <option value="Website">Website</option>
                                <option value="PDF">PDF</option>
                                <option value="API">API</option>
                                <option value="Database">Database</option>
                                <option value="Repository">Repository</option>
                            </select>
                        </div>
                        <div className="flex gap-3 pt-5">
                            <button onClick={() => { setShowForm(false); setEditingId(null); }} className="flex-1 px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-all cursor-pointer">Cancel</button>
                            <button
                                onClick={() => saveMutation.mutate(editingId ? { ...form, id: editingId } : form)}
                                className="flex-1 px-4 py-3 rounded-xl bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest hover:bg-emerald-400 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                            >
                                Confirm Store
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isLoading ? (
                <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="skeleton h-16 w-full rounded-2xl" />)}</div>
            ) : (
                <div className="tactical-panel rounded-2xl overflow-hidden border border-slate-800/50 shadow-2xl">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-[#020617] border-b border-slate-800/50">
                                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">Intel Resource</th>
                                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">Arch Layer</th>
                                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">Operational Status</th>
                                <th className="px-6 py-4 text-right pr-10 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/30">
                            {resources.filter(r => !r.archived).map((r) => (
                                <tr key={r.id} className="group hover:bg-white/[0.02] transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="text-[12px] font-bold text-slate-200 group-hover:text-white transition-colors">{r.title}</div>
                                        <div className="text-[10px] text-slate-500 flex items-center gap-1.5 mt-1 font-medium">
                                            <ExternalLink className="w-3 h-3 text-slate-600" />
                                            <span className="truncate max-w-[200px]">{r.url}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-2.5 py-1 rounded bg-slate-900 border border-slate-800">
                                            {r.category}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            <div className={`w-1.5 h-1.5 rounded-full ${r.link_status === 'active' ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : r.link_status === 'dead' ? 'bg-red-500 shadow-[0_0_8px_#ef4444]' : 'bg-slate-600'}`} />
                                            <span className={`text-[10px] font-black uppercase tracking-widest ${r.link_status === 'active' ? 'text-emerald-400' : r.link_status === 'dead' ? 'text-red-400' : 'text-slate-500'}`}>
                                                {r.link_status}
                                            </span>
                                        </div>
                                        <div className="text-[9px] text-slate-600 mt-1 uppercase font-bold tracking-tight">Last verified: {r.last_checked_at ? formatTimestamp(r.last_checked_at).split(' ')[0] : 'NEVER'}</div>
                                    </td>
                                    <td className="px-6 py-4 text-right pr-6">
                                        <div className="flex items-center justify-end gap-2 pr-2 opacity-30 group-hover:opacity-100 transition-opacity">
                                            <button onClick={() => { setForm({ title: r.title, description: r.description || '', url: r.url, category: r.category || 'tools', source_type: r.source_type || 'Website', threat_tags: r.threat_tags || [] }); setEditingId(r.id); setShowForm(true); }} className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:text-emerald-400 hover:border-emerald-500/30 transition-all cursor-pointer">
                                                <Edit3 className="w-3.5 h-3.5" />
                                            </button>
                                            <button onClick={() => deleteMutation.mutate(r.id)} className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:text-red-400 hover:border-red-500/30 transition-all cursor-pointer">
                                                <Trash2 className="w-3.5 h-3.5" />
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
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-black text-white uppercase tracking-tight mb-2">Signal Broadcast</h2>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Manual injection for live intelligence pulse feed</p>
                </div>
                <button
                    onClick={() => { setShowForm(true); resetForm(); }}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest hover:bg-emerald-400 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    Broadcast New Signal
                </button>
            </div>

            {showForm && (
                <div className="tactical-panel rounded-2xl p-6 border border-slate-800/50 space-y-4 animate-fade-in shadow-2xl">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Radio className="w-4 h-4 text-emerald-500" />
                            <span className="text-[10px] font-black text-white uppercase tracking-widest">Signal Formulation</span>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1 bg-red-500/10 rounded border border-red-500/20">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                            <span className="text-[8px] font-black text-red-500 uppercase tracking-[0.2em]">Transmission Active</span>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-1">Headline Bulletin</label>
                        <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. BREAKING: Infrastructure breach detected in North Corridor..." className="w-full px-4 py-3 rounded-xl bg-[#020617] border border-slate-800 text-sm text-slate-200 outline-none focus:border-emerald-500/30 focus:ring-1 focus:ring-emerald-500/20 transition-all shadow-inner" />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-1">Transmission Content</label>
                        <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Detailed intelligence data, technical markers, or translated briefings..." rows={3} className="w-full px-4 py-3 rounded-xl bg-[#020617] border border-slate-800 text-sm text-slate-200 outline-none resize-none focus:border-emerald-500/30 focus:ring-1 focus:ring-emerald-500/20 transition-all shadow-inner" />
                    </div>

                    <div className="grid grid-cols-4 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-1">Source Agent/Org</label>
                            <input value={form.source_name} onChange={(e) => setForm({ ...form, source_name: e.target.value })} placeholder="e.g. CISA, OSINT-JO" className="w-full px-4 py-2.5 rounded-xl bg-[#020617] border border-slate-800 text-[11px] text-slate-200 outline-none" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-1">Intel Source URL</label>
                            <input value={form.source_url} onChange={(e) => setForm({ ...form, source_url: e.target.value })} placeholder="https://..." className="w-full px-4 py-2.5 rounded-xl bg-[#020617] border border-slate-800 text-[11px] text-slate-200 outline-none" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-1">Severity Tier</label>
                            <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} className="w-full px-4 py-2.5 rounded-xl bg-[#020617] border border-slate-800 text-[11px] font-bold text-slate-200 outline-none cursor-pointer">
                                <option value="low">LOW PRIORITY</option>
                                <option value="medium">MEDIUM INTEL</option>
                                <option value="high">HIGH PRIORITY</option>
                                <option value="critical">CRITICAL INCIDENT</option>
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-1">Geo-Markers (Optional)</label>
                            <div className="flex gap-2">
                                <input value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} placeholder="Lat" className="w-1/2 px-2 py-2.5 rounded-xl bg-[#020617] border border-slate-800 text-[11px] text-slate-200 outline-none" />
                                <input value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} placeholder="Lng" className="w-1/2 px-2 py-2.5 rounded-xl bg-[#020617] border border-slate-800 text-[11px] text-slate-200 outline-none" />
                            </div>
                        </div>
                    </div>
                    <div className="flex gap-3 justify-end pt-2">
                        <button onClick={() => setShowForm(false)} className="px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-300 transition-all cursor-pointer">Discard Draft</button>
                        <button
                            onClick={() => saveMutation.mutate(form)}
                            className="px-8 py-2.5 rounded-xl bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest hover:bg-emerald-400 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                        >
                            Authorize Broadcast
                        </button>
                    </div>
                </div>
            )}

            {isLoading ? (
                <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="skeleton h-20 w-full rounded-2xl" />)}</div>
            ) : (
                <div className="space-y-3">
                    {items.map((item) => (
                        <div key={item.id} className="group relative tactical-panel rounded-2xl p-5 border border-slate-800/50 hover:bg-white/[0.02] transition-all animate-fade-in shadow-lg">
                            <div
                                className="absolute left-0 top-4 bottom-4 w-1 rounded-r-full"
                                style={{ backgroundColor: severityColor(item.severity) }}
                            />
                            <div className="flex items-start justify-between">
                                <div className="flex-1 min-w-0 ml-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <span
                                            className="text-[9px] font-black uppercase tracking-[0.2em] px-2.5 py-1 rounded border"
                                            style={{
                                                backgroundColor: `${severityColor(item.severity)}08`,
                                                borderColor: `${severityColor(item.severity)}30`,
                                                color: severityColor(item.severity)
                                            }}
                                        >
                                            {item.severity === 'critical' ? 'CRITICAL SIGNAL' : `${item.severity} SEVERITY`}
                                        </span>
                                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{item.source_name || 'ANONYMOUS SOURCE'}</span>
                                        <div className="h-3 w-[1px] bg-slate-800" />
                                        <span className="text-[10px] font-bold text-slate-600 uppercase tracking-tight">{formatTimestamp(item.created_at)}</span>
                                    </div>
                                    <h4 className="text-[13px] font-black text-slate-200 group-hover:text-emerald-400 transition-colors uppercase tracking-tight">{item.title}</h4>
                                    <p className="text-[11px] text-slate-500 mt-2 line-clamp-1 italic">{item.content}</p>
                                </div>
                                <button onClick={() => deleteMutation.mutate(item.id)} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-500 hover:text-red-400 hover:border-red-500/30 transition-all ml-4 cursor-pointer opacity-30 group-hover:opacity-100">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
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
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-black text-white uppercase tracking-tight mb-2">Theater Management</h2>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Geospatial event logging and theater overlay control</p>
                </div>
                <button
                    onClick={() => setShowForm(true)}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest hover:bg-emerald-400 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    Pin Tactical Event
                </button>
            </div>

            {/* Layer Stats Grid */}
            <div className="grid grid-cols-5 gap-4">
                {layerStats.map((s) => (
                    <div key={s.layer} className="tactical-panel rounded-2xl p-4 border border-slate-800/50 flex flex-col items-center">
                        <div className="text-2xl font-black text-white mb-0.5">{s.count}</div>
                        <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{s.layer} Events</div>
                        <div className={`mt-2 h-0.5 w-8 rounded-full`} style={{ backgroundColor: severityColor('medium') }} />
                    </div>
                ))}
            </div>

            {showForm && (
                <div className="tactical-panel rounded-2xl p-6 border border-slate-800/50 space-y-4 animate-fade-in shadow-2xl">
                    <div className="flex items-center gap-2 mb-2">
                        <Map className="w-4 h-4 text-emerald-500" />
                        <span className="text-[10px] font-black text-white uppercase tracking-widest">Theater Event Formulation</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-1">Event Identifier</label>
                            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Kinetic Strike: Sector 7" className="w-full px-4 py-3 rounded-xl bg-[#020617] border border-slate-800 text-sm text-slate-200 outline-none" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-1">Latitude</label>
                                <input value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} placeholder="0.0000" className="w-full px-4 py-3 rounded-xl bg-[#020617] border border-slate-800 text-sm text-slate-200 outline-none" />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-1">Longitude</label>
                                <input value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} placeholder="0.0000" className="w-full px-4 py-3 rounded-xl bg-[#020617] border border-slate-800 text-sm text-slate-200 outline-none" />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-1">Situational Update (Description)</label>
                        <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Field observations and technical theater notes..." rows={2} className="w-full px-4 py-3 rounded-xl bg-[#020617] border border-slate-800 text-sm text-slate-200 outline-none resize-none" />
                    </div>

                    <div className="grid grid-cols-4 gap-4">
                        <select value={form.layer} onChange={(e) => setForm({ ...form, layer: e.target.value })} className="px-4 py-3 rounded-xl bg-[#020617] border border-slate-800 text-[11px] font-black uppercase tracking-widest text-slate-200 outline-none cursor-pointer">
                            <option value="conflict">CONFLICT LAYER</option>
                            <option value="cyber">CYBER LAYER</option>
                            <option value="infrastructure">INFRASTRUCTURE</option>
                            <option value="protest">PROTEST LAYER</option>
                            <option value="cbrn">CBRN LAYER</option>
                        </select>
                        <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} className="px-4 py-3 rounded-xl bg-[#020617] border border-slate-800 text-[11px] font-black uppercase tracking-widest text-slate-200 outline-none cursor-pointer">
                            <option value="low">LOW SEVERITY</option>
                            <option value="medium">MEDIUM SEVERITY</option>
                            <option value="high">HIGH SEVERITY</option>
                            <option value="critical">CRITICAL ALERT</option>
                        </select>
                        <input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="Source Agent" className="px-4 py-3 rounded-xl bg-[#020617] border border-slate-800 text-[11px] text-slate-200 outline-none" />
                        <div className="flex gap-3">
                            <button onClick={() => setShowForm(false)} className="flex-1 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-300 transition-all cursor-pointer">Discard</button>
                            <button
                                onClick={() => saveMutation.mutate(form)}
                                className="flex-[2] bg-emerald-500 rounded-xl text-white text-[10px] font-black uppercase tracking-widest hover:bg-emerald-400 transition-all cursor-pointer"
                            >
                                Validate and Pin
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isLoading ? (
                <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="skeleton h-16 w-full rounded-2xl" />)}</div>
            ) : (
                <div className="tactical-panel rounded-2xl overflow-hidden border border-slate-800/50 shadow-2xl">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-[#020617] border-b border-slate-800/50">
                                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">Theater Event</th>
                                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">Layer & Loc</th>
                                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">Severity</th>
                                <th className="px-6 py-4 text-right pr-10 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/30">
                            {events.map((evt) => (
                                <tr key={evt.id} className="group hover:bg-white/[0.02] transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="text-[12px] font-bold text-slate-200 uppercase tracking-tight">{evt.title}</div>
                                        <div className="text-[10px] text-slate-600 mt-1 uppercase font-bold tracking-widest">ID: {evt.id.split('-')[0]}</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 py-0.5 rounded bg-slate-900 border border-slate-800">{evt.layer}</span>
                                            <span className="text-[10px] text-slate-600 font-bold">{evt.lat.toFixed(4)} / {evt.lng.toFixed(4)}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            <div className={`w-1.5 h-1.5 rounded-full`} style={{ backgroundColor: severityColor(evt.severity), boxShadow: `0 0 8px ${severityColor(evt.severity)}` }} />
                                            <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: severityColor(evt.severity) }}>
                                                {evt.severity}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right pr-6">
                                        <button onClick={() => deleteMutation.mutate(evt.id)} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-500 hover:text-red-400 hover:border-red-500/30 transition-all cursor-pointer opacity-30 group-hover:opacity-100">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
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
        <div className="space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-black text-white uppercase tracking-tight mb-2">Personnel Directory</h2>
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Authorized system analysts and administrator roster</p>
                </div>
                <div className="flex items-center gap-4 px-4 py-2 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    <span className="text-[10px] font-black text-amber-500/80 uppercase tracking-widest leading-tight">Admin synchronization<br />required from Auth Module</span>
                </div>
            </div>

            {isLoading ? (
                <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="skeleton h-16 w-full rounded-2xl" />)}</div>
            ) : (
                <div className="tactical-panel rounded-2xl overflow-hidden border border-slate-800/50 shadow-2xl">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-[#020617] border-b border-slate-800/50">
                                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">Agent Identity</th>
                                <th className="px-6 py-4 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">Clearance Status</th>
                                <th className="px-6 py-4 text-right pr-10 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em]">Operational Access</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/30">
                            {users.map((u: Record<string, unknown>) => (
                                <tr key={u.id as string} className="group hover:bg-white/[0.02] transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="text-[12px] font-bold text-slate-200 uppercase tracking-tight">{u.display_name as string || 'Unidentified Analyst'}</div>
                                        <div className="text-[10px] text-slate-500 mt-1 uppercase font-bold tracking-tight">{u.email as string}</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            <span className={`text-[10px] font-black uppercase tracking-widest ${u.is_active ? 'text-emerald-400' : 'text-red-400'}`}>
                                                {u.is_active ? 'ACTIVE CLEARANCE' : 'ACCESS REVOKED'}
                                            </span>
                                        </div>
                                        <div className="text-[9px] text-slate-600 mt-1 uppercase font-bold tracking-tight">Authenticated via Supabase Auth</div>
                                    </td>
                                    <td className="px-6 py-4 text-right pr-10">
                                        <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                            Last Portal Entry: <span className="text-slate-300">{u.last_login_at ? formatTimestamp(u.last_login_at as string) : 'DATABASE SNAPSHOT'}</span>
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
        <div className="space-y-8">
            <div>
                <h2 className="text-2xl font-black text-white uppercase tracking-tight mb-2">Neural Asset Configuration</h2>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Local LLM proxy and inference hardware status</p>
            </div>

            <div className="grid grid-cols-2 gap-8">
                {/* Ollama Connection Card */}
                <div className="tactical-panel rounded-2xl p-6 border border-slate-800/50 space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Brain className="w-5 h-5 text-emerald-500" />
                            <span className="text-[11px] font-black text-white uppercase tracking-widest">Local Matrix Status</span>
                        </div>
                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border ${ollamaStatus === 'connected' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-500'}`}>
                            <span className={`w-2 h-2 rounded-full ${ollamaStatus === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
                            <span className="text-[9px] font-black uppercase tracking-widest">{ollamaStatus === 'connected' ? 'Active Link' : 'Matrix Error'}</span>
                        </div>
                    </div>

                    <div className="bg-[#020617] rounded-xl p-4 border border-slate-800/50">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Ollama Proxy Status</h4>
                        <p className="text-[11px] text-slate-500 leading-relaxed italic">The system is currently utilizing local inference hardware. No external telemetry or third-party AI APIs are authorized for this environment.</p>
                    </div>
                </div>

                {/* Model Selection Card */}
                <div className="tactical-panel rounded-2xl p-6 border border-slate-800/50 space-y-4">
                    <div className="flex items-center gap-3">
                        <Filter className="w-5 h-5 text-emerald-500" />
                        <span className="text-[11px] font-black text-white uppercase tracking-widest">Active Core Logic</span>
                    </div>

                    <div className="space-y-4">
                        <div className="relative">
                            <select
                                value={selectedModel}
                                onChange={(e) => setSelectedModel(e.target.value)}
                                className="w-full px-4 py-3 rounded-xl bg-[#020617] border border-slate-800 text-[11px] font-bold text-slate-200 uppercase tracking-widest outline-none appearance-none cursor-pointer focus:border-emerald-500/30 transition-all"
                            >
                                <option value="">Select Primary Model Core...</option>
                                {models.map((m) => <option key={m.name} value={m.name}>{m.name.toUpperCase()}</option>)}
                            </select>
                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600 pointer-events-none" />
                        </div>

                        <button onClick={fetchModels} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-[9px] font-black uppercase tracking-widest text-slate-400 hover:text-emerald-400 hover:border-emerald-500/30 transition-all cursor-pointer">
                            <RefreshCw className="w-3.5 h-3.5" /> Synchronize Model List
                        </button>
                    </div>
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
        <div className="space-y-8">
            <div>
                <h2 className="text-2xl font-black text-white uppercase tracking-tight mb-2">Platform Infrastructure</h2>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Real-time health telemetry and service synchronization status</p>
            </div>

            {isLoading ? (
                <div className="grid grid-cols-3 gap-6">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}</div>
            ) : (
                <>
                    <div className="grid grid-cols-3 gap-6">
                        {checks.map((c) => (
                            <div key={c.label} className="tactical-panel rounded-2xl p-5 border border-slate-800/50 relative overflow-hidden">
                                {c.status === 'connected' && (
                                    <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/5 rotate-45 translate-x-8 -translate-y-8 pointer-events-none" />
                                )}
                                <div className="flex items-center justify-between mb-4">
                                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 transition-colors group-hover:text-emerald-500">
                                        {c.icon}
                                    </div>
                                    <div className={`flex items-center gap-2 px-3 py-1 rounded-lg border ${c.status === 'connected' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-amber-500/10 border-amber-500/20 text-amber-500'}`}>
                                        <span className={`w-1.5 h-1.5 rounded-full ${c.status === 'connected' ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-amber-500 animate-pulse'}`} />
                                        <span className="text-[9px] font-black uppercase tracking-widest">{c.status === 'connected' ? 'NOMINAL' : 'CHECKING'}</span>
                                    </div>
                                </div>
                                <div className="text-[11px] font-black text-white uppercase tracking-widest mb-0.5">{c.label} Cluster</div>
                                <div className="text-[9px] font-bold text-slate-600 uppercase tracking-tight">System Node Status Verified</div>
                            </div>
                        ))}
                    </div>

                    {/* Metric Grid */}
                    <div className="px-1 text-[10px] font-black text-slate-600 uppercase tracking-[0.2em] mb-[-16px]">Database Volumes</div>
                    <div className="grid grid-cols-4 gap-6">
                        {[
                            { label: 'Intel Resources', value: health?.total_resources || 0, icon: <Database className="w-3.5 h-3.5" /> },
                            { label: 'Inactive Links', value: health?.dead_link_count || 0, color: (health?.dead_link_count || 0) > 0 ? '#EF4444' : undefined, icon: <XCircle className="w-3.5 h-3.5" /> },
                            { label: 'Theater Events', value: health?.total_events || 0, icon: <Map className="w-3.5 h-3.5" /> },
                            { label: 'Pulse Broadcats', value: health?.total_pulse_items || 0, icon: <Radio className="w-3.5 h-3.5" /> },
                        ].map((m) => (
                            <div key={m.label} className="tactical-panel rounded-2xl p-5 border border-slate-800/50">
                                <div className="flex items-center gap-2 mb-3 text-slate-500">
                                    {m.icon}
                                    <span className="text-[9px] font-black uppercase tracking-widest">{m.label}</span>
                                </div>
                                <div className="text-3xl font-black tracking-tight" style={{ color: m.color || '#E2E8F0' }}>{m.value}</div>
                                <div className="h-1 w-full bg-slate-900 rounded-full mt-4 overflow-hidden">
                                    <div className="h-full bg-emerald-500" style={{ width: '65%' }} />
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Automations/Cron Status */}
                    <div className="tactical-panel rounded-2xl p-6 border border-slate-800/50">
                        <div className="flex items-center gap-3 mb-6">
                            <RefreshCw className="w-5 h-5 text-emerald-500" />
                            <span className="text-[11px] font-black text-white uppercase tracking-widest">Automation Scheduler Telemetry</span>
                        </div>
                        <div className="grid grid-cols-2 gap-12">
                            <div className="space-y-4">
                                <div className="flex items-center justify-between border-b border-slate-800/50 pb-4">
                                    <div className="flex flex-col">
                                        <span className="text-[11px] font-black text-slate-200 uppercase tracking-widest">Link Integrity Monitor</span>
                                        <span className="text-[9px] font-bold text-slate-600 uppercase mt-0.5 tracking-tight">Recurring Service Node</span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest block">Operational</span>
                                        <span className="text-[9px] font-bold text-slate-500 block">Last Run: {health?.cron_link_health_last_run ? formatTimestamp(health.cron_link_health_last_run) : 'NEVER'}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <div className="flex items-center justify-between border-b border-slate-800/50 pb-4">
                                    <div className="flex flex-col">
                                        <span className="text-[11px] font-black text-slate-200 uppercase tracking-widest">Event Expiry Logic</span>
                                        <span className="text-[9px] font-bold text-slate-600 uppercase mt-0.5 tracking-tight">Theater Cleanup Loop</span>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest block">Operational</span>
                                        <span className="text-[9px] font-bold text-slate-500 block">Last Run: {health?.cron_event_expiry_last_run ? formatTimestamp(health.cron_event_expiry_last_run) : 'NEVER'}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
