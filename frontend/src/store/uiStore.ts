import { create } from 'zustand';
import type { EventLayer } from '@/types/events';
import type { SynthesisMode } from '@/types/ai';

interface UIState {
    // Pane collapse
    vaultCollapsed: boolean;
    pulseCollapsed: boolean;
    casesCollapsed: boolean;
    toggleVault: () => void;
    togglePulse: () => void;
    toggleCases: () => void;

    // Map state
    mapCenter: [number, number];
    mapZoom: number;
    activeLayers: EventLayer[];
    timeFilter: '24h' | '7d' | '30d' | 'all';
    setMapCenter: (center: [number, number]) => void;
    setMapZoom: (zoom: number) => void;
    toggleLayer: (layer: EventLayer) => void;
    setTimeFilter: (filter: '24h' | '7d' | '30d' | 'all') => void;

    // AI Panel
    aiPanelOpen: boolean;
    aiInputText: string;
    aiMode: SynthesisMode;
    setAIPanelOpen: (open: boolean) => void;
    setAIInputText: (text: string) => void;
    setAIMode: (mode: SynthesisMode) => void;
    sendToAI: (text: string) => void;

    // Vault filters
    vaultSearch: string;
    vaultCategory: string;
    vaultThreatFilter: string;
    setVaultSearch: (s: string) => void;
    setVaultCategory: (c: string) => void;
    setVaultThreatFilter: (t: string) => void;

    // Pulse filter
    pulseSeverityFilter: string;
    setPulseSeverityFilter: (s: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
    vaultCollapsed: false,
    pulseCollapsed: false,
    casesCollapsed: true, // Cases usually start closed
    toggleVault: () => set((s) => ({ vaultCollapsed: !s.vaultCollapsed })),
    togglePulse: () => set((s) => ({ pulseCollapsed: !s.pulseCollapsed })),
    toggleCases: () => set((s) => ({ casesCollapsed: !s.casesCollapsed })),

    mapCenter: [35.0, 38.0],
    mapZoom: 3,
    activeLayers: ['conflict', 'cyber', 'infrastructure', 'protest', 'cbrn'],
    timeFilter: 'all',
    setMapCenter: (center) => set({ mapCenter: center }),
    setMapZoom: (zoom) => set({ mapZoom: zoom }),
    toggleLayer: (layer) =>
        set((s) => ({
            activeLayers: s.activeLayers.includes(layer)
                ? s.activeLayers.filter((l) => l !== layer)
                : [...s.activeLayers, layer],
        })),
    setTimeFilter: (filter) => set({ timeFilter: filter }),

    aiPanelOpen: false,
    aiInputText: '',
    aiMode: 'summarize',
    setAIPanelOpen: (open) => set({ aiPanelOpen: open }),
    setAIInputText: (text) => set({ aiInputText: text }),
    setAIMode: (mode) => set({ aiMode: mode }),
    sendToAI: (text) => set({ aiPanelOpen: true, aiInputText: text, aiMode: 'summarize' }),

    vaultSearch: '',
    vaultCategory: 'all',
    vaultThreatFilter: 'all',
    setVaultSearch: (s) => set({ vaultSearch: s }),
    setVaultCategory: (c) => set({ vaultCategory: c }),
    setVaultThreatFilter: (t) => set({ vaultThreatFilter: t }),

    pulseSeverityFilter: 'all',
    setPulseSeverityFilter: (s) => set({ pulseSeverityFilter: s }),
}));
