import { useUIStore } from '@/store/uiStore';
import { useRealtimeSubscription } from '@/hooks/useIntelligence';
import VaultPane from '@/components/vault/VaultPane';
import TacticalMap from '@/components/map/TacticalMap';
import PulseFeed from '@/components/pulse/PulseFeed';
import CasePane from '@/components/cases/CasePane';
import AISynthesisPanel from '@/components/ai/AISynthesisPanel';
import TopNav from '@/components/layout/TopNav';

export default function Dashboard() {
    const { vaultCollapsed, pulseCollapsed, casesCollapsed } = useUIStore();
    useRealtimeSubscription();

    return (
        <div className="h-screen w-screen flex flex-col overflow-hidden bg-brand-slate selection:bg-emerald-500/30 scanline-container relative">
            <div className="absolute inset-0 tactical-grid pointer-events-none opacity-40 z-0" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.02)_0%,transparent_100%)] pointer-events-none z-0" />

            <TopNav />

            <div className="flex-1 flex overflow-hidden relative z-10">
                {/* Left Pane — The Vault */}
                <aside
                    className={`flex-shrink-0 z-10 transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${vaultCollapsed ? 'w-0 border-r-0' : 'w-[280px] lg:w-[320px] border-r border-slate-800/50'
                        } overflow-hidden bg-[#0F172A]/80 backdrop-blur-xl`}
                >
                    <div className="h-full w-[280px] lg:w-[320px]">
                        <VaultPane />
                    </div>
                </aside>

                {/* Center Pane — Tactical Map */}
                <main className="flex-1 relative overflow-hidden bg-[#020617]">
                    <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" style={{
                        backgroundImage: 'radial-gradient(circle at center, rgba(16,185,129,0.05) 0%, transparent 70%)'
                    }} />
                    <TacticalMap />
                </main>

                {/* Right Group: Signals and Cases */}
                <div className="flex flex-shrink-0 overflow-hidden h-full">
                    {/* Live Pulse Feed */}
                    <aside
                        className={`transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${pulseCollapsed ? 'w-0 border-l-0' : 'w-[320px] lg:w-[360px] border-l border-slate-800/50'
                            } overflow-hidden bg-[#0F172A]/80 backdrop-blur-xl`}
                    >
                        <div className="h-full w-[320px] lg:w-[360px]">
                            <PulseFeed />
                        </div>
                    </aside>

                    {/* Active Cases Workspace */}
                    <aside
                        className={`transition-all duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${casesCollapsed ? 'w-0 border-l-0' : 'w-[320px] lg:w-[360px] border-l border-slate-800/50'
                            } overflow-hidden bg-[#0F172A]/80 backdrop-blur-xl`}
                    >
                        <div className="h-full w-[320px] lg:w-[360px]">
                            <CasePane />
                        </div>
                    </aside>
                </div>

                {/* AI Synthesis Panel (floating overlay) */}
                <AISynthesisPanel />
            </div>

            {/* Bottom Status Bar */}
            <footer className="h-6 px-4 flex items-center justify-between border-t border-slate-800/50 bg-[#020617] z-50">
                <div className="flex gap-6 items-center overflow-hidden whitespace-nowrap">
                    <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest leading-none">V-Nexus System Nominal</span>
                    </div>
                    <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest leading-none">Neural Core: Active Link</span>
                    <div className="h-3 w-[1px] bg-slate-800" />
                    <span className="text-[9px] font-black text-emerald-500/50 uppercase tracking-widest leading-none animate-pulse">Encryption Status: AES-256 Enabled</span>
                </div>
                <div className="text-[9px] font-black text-slate-700 uppercase tracking-[0.2em] leading-none">
                    Vanguard Nexus Intelligence Platform v2.0
                </div>
            </footer>
        </div>
    );
}
