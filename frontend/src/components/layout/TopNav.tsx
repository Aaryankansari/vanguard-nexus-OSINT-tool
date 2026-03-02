import { useNavigate } from 'react-router-dom';
import { useUIStore } from '@/store/uiStore';
import {
    Shield, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen,
    Brain, Settings, Folder
} from 'lucide-react';

export default function TopNav() {
    const navigate = useNavigate();
    const {
        vaultCollapsed, pulseCollapsed, toggleVault, togglePulse,
        setAIPanelOpen, aiPanelOpen,
    } = useUIStore();

    return (
        <div className="flex items-center justify-between px-3 py-2 flex-shrink-0" style={{ background: '#0F172A', borderBottom: '1px solid #334155' }}>
            {/* Left */}
            <div className="flex items-center gap-2">
                <button onClick={toggleVault} className="p-1.5 rounded-md hover:bg-slate-800 transition-colors cursor-pointer" title={vaultCollapsed ? 'Show Vault' : 'Hide Vault'}>
                    {vaultCollapsed ? <PanelLeftOpen className="w-4 h-4 text-slate-400" /> : <PanelLeftClose className="w-4 h-4 text-slate-400" />}
                </button>
                <div className="flex items-center gap-2 px-2">
                    <Shield className="w-4 h-4 text-emerald-500" />
                    <span className="text-sm font-bold tracking-tight text-slate-200">VANGUARD NEXUS</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded text-emerald-400/70 hidden sm:inline-block" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.12)' }}>
                        v2.0
                    </span>
                </div>
            </div>

            {/* Center */}
            <div className="flex items-center gap-1">
                <button
                    onClick={() => setAIPanelOpen(!aiPanelOpen)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer ${aiPanelOpen ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
                        }`}
                    style={aiPanelOpen ? { background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' } : { background: 'transparent' }}
                >
                    <Brain className="w-3.5 h-3.5" />
                    AI Synthesis
                </button>
                <button
                    onClick={() => navigate('/admin')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                >
                    <Settings className="w-3.5 h-3.5" />
                    Admin
                </button>
                <button
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                    title="Case Folders"
                >
                    <Folder className="w-3.5 h-3.5" />
                    Cases
                </button>
            </div>

            {/* Right */}
            <div className="flex items-center gap-2">
                <button onClick={togglePulse} className="p-1.5 rounded-md hover:bg-slate-800 transition-colors cursor-pointer" title={pulseCollapsed ? 'Show Pulse' : 'Hide Pulse'}>
                    {pulseCollapsed ? <PanelRightOpen className="w-4 h-4 text-slate-400" /> : <PanelRightClose className="w-4 h-4 text-slate-400" />}
                </button>
            </div>
        </div>
    );
}
