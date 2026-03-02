import { useUIStore } from '@/store/uiStore';
import { useRealtimeSubscription } from '@/hooks/useIntelligence';
import VaultPane from '@/components/vault/VaultPane';
import TacticalMap from '@/components/map/TacticalMap';
import PulseFeed from '@/components/pulse/PulseFeed';
import AISynthesisPanel from '@/components/ai/AISynthesisPanel';
import TopNav from '@/components/layout/TopNav';

export default function Dashboard() {
    const { vaultCollapsed, pulseCollapsed } = useUIStore();
    useRealtimeSubscription();

    return (
        <div className="h-screen w-screen flex flex-col overflow-hidden" style={{ background: '#020617' }}>
            <TopNav />
            <div className="flex-1 flex overflow-hidden">
                {/* Left Pane — The Vault */}
                <div
                    className="flex-shrink-0 overflow-hidden transition-all duration-300 ease-in-out"
                    style={{
                        width: vaultCollapsed ? '0px' : '300px',
                        minWidth: vaultCollapsed ? '0px' : '300px',
                        borderRight: vaultCollapsed ? 'none' : '1px solid #334155',
                        background: '#0F172A',
                    }}
                >
                    {!vaultCollapsed && <VaultPane />}
                </div>

                {/* Center Pane — Tactical Map */}
                <div className="flex-1 relative overflow-hidden">
                    <TacticalMap />
                </div>

                {/* Right Pane — Live Pulse Feed */}
                <div
                    className="flex-shrink-0 overflow-hidden transition-all duration-300 ease-in-out"
                    style={{
                        width: pulseCollapsed ? '0px' : '340px',
                        minWidth: pulseCollapsed ? '0px' : '340px',
                        borderLeft: pulseCollapsed ? 'none' : '1px solid #334155',
                        background: '#0F172A',
                    }}
                >
                    {!pulseCollapsed && <PulseFeed />}
                </div>
            </div>

            {/* AI Synthesis Panel (floating dialog) */}
            <AISynthesisPanel />
        </div>
    );
}
