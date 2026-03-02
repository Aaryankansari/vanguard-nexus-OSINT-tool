import { useUIStore } from '@/store/uiStore';
import { useAI } from '@/hooks/useAI';
import type { SynthesisMode } from '@/types/ai';
import {
    X, Brain, Play, Copy, Loader2, StopCircle,
    ChevronDown, Bookmark, Cpu
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useSaveToCase } from '@/hooks/useCases';

const modes: { id: SynthesisMode; label: string; desc: string }[] = [
    { id: 'summarize', label: 'Summarize', desc: 'Core Intel Summary' },
    { id: 'translate', label: 'Translate', desc: 'English Translation' },
    { id: 'threat_extract', label: 'Threat Extract', desc: 'IOC & Entity Strip' },
    { id: 'tone_analysis', label: 'Tone Analysis', desc: 'Rhetorical Analysis' },
];

export default function AISynthesisPanel() {
    const { aiPanelOpen, setAIPanelOpen, aiInputText, setAIInputText, aiMode, setAIMode } = useUIStore();
    const { output, isStreaming, error, synthesize, abort, reset } = useAI();
    const outputRef = useRef<HTMLDivElement>(null);
    const [copied, setCopied] = useState(false);
    const { mutate: saveToCase } = useSaveToCase();
    const [isSaved, setIsSaved] = useState(false);

    useEffect(() => {
        if (outputRef.current) {
            outputRef.current.scrollTop = outputRef.current.scrollHeight;
        }
    }, [output]);

    if (!aiPanelOpen) return null;

    const handleSubmit = () => {
        if (!aiInputText.trim()) return;
        reset();
        synthesize(aiInputText, aiMode);
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(output);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleSave = () => {
        if (!output || isStreaming) return;
        saveToCase({
            item_type: 'ai_result',
            label: `AI Synthesis: ${aiInputText.slice(0, 30)}...`,
            notes: output.slice(0, 200),
        }, {
            onSuccess: () => {
                setIsSaved(true);
                setTimeout(() => setIsSaved(false), 2000);
            }
        });
    };

    return (
        <div className="fixed bottom-10 right-10 z-[100] w-[420px] animate-fade-in pointer-events-auto group/ai">
            <div className="tactical-panel rounded-lg overflow-hidden shadow-[0_32px_80px_rgba(0,0,0,0.8)] border border-slate-800/50 flex flex-col bg-slate-950/95 backdrop-blur-2xl">
                {/* HUD Corners for the float panel */}
                <div className="hud-corner hud-corner-tl" />
                <div className="hud-corner hud-corner-tr" />
                <div className="hud-corner hud-corner-bl" />
                <div className="hud-corner hud-corner-br" />

                {/* Header */}
                <div className="flex items-center justify-between px-6 py-5 bg-slate-900/50 border-b border-slate-800/50">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20">
                            <Brain className="w-5 h-5 text-emerald-500" />
                        </div>
                        <div>
                            <h2 className="text-sm font-black tracking-widest text-white uppercase font-mono leading-none">Neural Core</h2>
                            <div className="flex items-center gap-1.5 mt-1.5">
                                <span className={`w-1.5 h-1.5 rounded-full ${isStreaming ? 'bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]' : 'bg-emerald-500/20'}`} />
                                <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-emerald-500/70 font-mono">Synthesizer v4.0.1</span>
                            </div>
                        </div>
                    </div>
                    <button
                        onClick={() => setAIPanelOpen(false)}
                        className="p-2 rounded hover:bg-white/5 text-slate-500 hover:text-slate-300 transition-all cursor-pointer border border-transparent hover:border-slate-800"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Mode Select Deck */}
                <div className="p-4 grid grid-cols-2 gap-2 bg-slate-950/50 border-b border-slate-800/30">
                    {modes.map((m) => (
                        <button
                            key={m.id}
                            onClick={() => setAIMode(m.id)}
                            className={`px-4 py-3 rounded text-[9px] font-black uppercase tracking-widest transition-all border text-left font-mono relative overflow-hidden ${aiMode === m.id
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                                : 'bg-slate-900 border-transparent text-slate-600 hover:text-slate-400 hover:bg-slate-800/50'
                                } cursor-pointer`}
                        >
                            <div className="flex flex-col">
                                <span>{m.label}</span>
                                <span className="text-[8px] font-bold opacity-40 mt-1 normal-case tracking-tight font-sans">{m.desc}</span>
                            </div>
                        </button>
                    ))}
                </div>

                {/* Processing Ingest */}
                <div className="p-6 space-y-5">
                    <div className="relative group/input">
                        <textarea
                            className="w-full h-32 bg-slate-950 border border-slate-800 rounded p-4 pt-8 text-[11px] text-slate-300 placeholder:text-slate-800 focus:border-emerald-500/30 outline-none transition-all resize-none shadow-inner font-mono leading-relaxed"
                            placeholder="AWAITING INTELLIGENCE TRANSMISSION..."
                            value={aiInputText}
                            onChange={(e) => setAIInputText(e.target.value)}
                        />
                        <div className="absolute top-3 left-4 pointer-events-none text-[8px] font-black text-slate-600 uppercase tracking-[0.4em] font-mono">
                            Ingest Buffer
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2 ml-1">
                                <Cpu className="w-3 h-3 text-slate-700" />
                                <span className="text-[9px] font-black text-slate-600 uppercase tracking-[0.3em] font-mono">Matrix Node</span>
                            </div>
                            <div className="relative">
                                <select className="w-full bg-slate-950 border border-slate-800 rounded py-2.5 px-4 text-[9px] font-black text-slate-400 appearance-none outline-none focus:border-slate-700 transition-all uppercase tracking-widest cursor-pointer font-mono">
                                    <option>LOCAL[llama3.2:3b]</option>
                                    <option>REMOTE[mistral:7b]</option>
                                    <option>CLOUD[gpt-4o-mini]</option>
                                </select>
                                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-700 pointer-events-none" />
                            </div>
                        </div>

                        <div className="pt-5 overflow-hidden">
                            <button
                                onClick={isStreaming ? abort : handleSubmit}
                                disabled={!aiInputText.trim() && !isStreaming}
                                className={`h-[42px] px-8 rounded flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] transition-all shadow-lg active:scale-95 cursor-pointer font-mono ${isStreaming
                                    ? 'bg-red-500/10 border border-red-500/30 text-red-500 hover:bg-red-500/20 animate-pulse'
                                    : 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-emerald-600/20'
                                    }`}
                            >
                                {isStreaming ? <StopCircle className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                                {isStreaming ? 'Abort' : 'Run'}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Synthesis Output Display */}
                {(output || error || isStreaming) && (
                    <div className="px-6 pb-8 border-t border-slate-800/30 pt-4 animate-fade-in bg-slate-900/10">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <span className={`w-1.5 h-1.5 rounded-full ${isStreaming ? 'bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]' : 'bg-slate-700'}`} />
                                <span className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] font-mono">
                                    {isStreaming ? 'Active Synthesis...' : 'Analysis Verified'}
                                </span>
                            </div>
                            {!isStreaming && output && (
                                <span className="text-[8px] font-black text-slate-800 uppercase tracking-widest font-mono">Sig_Len: {output.length}</span>
                            )}
                        </div>

                        <div
                            ref={outputRef}
                            className="ai-output-container w-full min-h-[140px] max-h-[220px] overflow-y-auto scrollbar-thin shadow-inner whitespace-pre-wrap"
                        >
                            {error ? (
                                <div className="flex items-center gap-3 text-red-400/80 bg-red-950/20 p-4 rounded border border-red-900/30 font-mono">
                                    <X className="w-4 h-4" />
                                    <span className="font-black uppercase tracking-widest text-[10px]">{error}</span>
                                </div>
                            ) : (
                                <span className={isStreaming ? 'streaming-cursor' : ''}>
                                    {output || (isStreaming && 'Initializing neural link...')}
                                </span>
                            )}
                        </div>

                        {!isStreaming && output && (
                            <div className="mt-5 flex items-center gap-2 animate-fade-in">
                                <button
                                    onClick={handleSave}
                                    disabled={isSaved}
                                    className={`flex-1 flex items-center justify-center gap-2 py-3 rounded border text-[9px] font-black uppercase tracking-[0.2em] transition-all cursor-pointer font-mono ${isSaved
                                        ? 'bg-amber-500/10 border-amber-500/50 text-amber-500'
                                        : 'bg-slate-950 border-slate-800 text-slate-500 hover:text-white hover:border-slate-700 shadow-md'
                                        }`}
                                >
                                    <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-500 text-amber-500' : ''}`} />
                                    {isSaved ? 'DEPOSITED' : 'SECURE RESULT'}
                                </button>
                                <button
                                    onClick={handleCopy}
                                    className="px-5 py-3 rounded bg-slate-950 border border-slate-800 text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] hover:text-white hover:border-slate-700 transition-all cursor-pointer flex items-center gap-2 font-mono"
                                >
                                    <Copy className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
