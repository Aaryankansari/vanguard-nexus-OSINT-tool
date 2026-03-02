import { useNavigate, useLocation } from 'react-router-dom';
import { useUIStore } from '@/store/uiStore';
import {
    Shield, Brain, Lock, FolderOpen
} from 'lucide-react';

export default function TopNav() {
    const navigate = useNavigate();
    const location = useLocation();
    const {
        vaultCollapsed, pulseCollapsed, casesCollapsed,
        toggleVault, togglePulse, toggleCases,
        setAIPanelOpen, aiPanelOpen,
    } = useUIStore();

    const isHome = location.pathname === '/';

    return (
        <div className="flex items-center justify-between px-6 py-4 flex-shrink-0 border-b border-slate-800/50 bg-[#020617]/80 backdrop-blur-xl z-50">
            {/* Left Section: Branding & Toggles */}
            <div className="flex items-center gap-6">
                <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate('/')}>
                    <Shield className="w-8 h-8 text-emerald-500 filter drop-shadow-[0_0_8px_rgba(16,185,129,0.4)] group-hover:drop-shadow-[0_0_12px_rgba(16,185,129,0.6)] transition-all" />
                    <div className="flex flex-col">
                        <span className="text-sm font-black tracking-[0.2em] text-white leading-none">VANGUARD</span>
                        <span className="text-sm font-black tracking-[0.2em] text-white leading-none mt-1">NEXUS</span>
                    </div>
                </div>

                <div className="h-8 w-[1px] bg-slate-800" />

                {isHome && (
                    <div className="flex items-center gap-6 text-[11px] font-bold tracking-widest text-slate-500 uppercase">
                        <button
                            onClick={toggleVault}
                            className={`hover:text-emerald-400 transition-colors uppercase cursor-pointer ${!vaultCollapsed ? 'text-emerald-400' : ''}`}
                        >
                            Vault
                        </button>
                        <span className="text-slate-800">|</span>
                        <button className="text-emerald-400 cursor-default">Map</button>
                        <span className="text-slate-800">|</span>
                        <button
                            onClick={togglePulse}
                            className={`hover:text-emerald-400 transition-colors uppercase cursor-pointer ${!pulseCollapsed ? 'text-emerald-400' : ''}`}
                        >
                            Pulse
                        </button>
                    </div>
                )}
            </div>

            {/* Right Section: Utilities & Profile */}
            <div className="flex items-center gap-4">
                <button
                    onClick={toggleCases}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all border ${!casesCollapsed
                        ? 'bg-amber-500/10 border-amber-500/50 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.1)]'
                        : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
                        } cursor-pointer`}
                >
                    <FolderOpen className="w-4 h-4" />
                    Cases
                </button>

                <button
                    onClick={() => setAIPanelOpen(!aiPanelOpen)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all border ${aiPanelOpen
                        ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                        : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
                        } cursor-pointer`}
                >
                    <Brain className="w-4 h-4" />
                    Synthesis
                </button>

                <button
                    onClick={() => navigate('/admin')}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent hover:border-slate-800 transition-all cursor-pointer"
                >
                    <Lock className="w-4 h-4" />
                    Admin
                </button>

                <div className="flex items-center gap-3 ml-2 pl-4 border-l border-slate-800">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-[10px] font-bold text-emerald-400 shadow-[inset_0_0_8px_rgba(16,185,129,0.1)]">
                        PA
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/5 border border-emerald-500/20">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]" />
                        <span className="text-[10px] font-black tracking-widest text-emerald-400 uppercase">Live</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
