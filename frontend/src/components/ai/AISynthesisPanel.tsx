import { useUIStore } from '@/store/uiStore';
import { useAI } from '@/hooks/useAI';
import type { SynthesisMode } from '@/types/ai';
import {
    X, Brain, Send, Copy, Save, Loader2, StopCircle,
    FileText, Languages, Crosshair, MessageSquare, Upload
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

const modes: { id: SynthesisMode; label: string; icon: React.ReactNode; desc: string }[] = [
    { id: 'summarize', label: 'Summarize', icon: <FileText className="w-3.5 h-3.5" />, desc: '3–5 sentence intelligence brief' },
    { id: 'translate', label: 'Translate & Summarize', icon: <Languages className="w-3.5 h-3.5" />, desc: 'Translate to English, then summarize' },
    { id: 'threat_extract', label: 'Threat Extract', icon: <Crosshair className="w-3.5 h-3.5" />, desc: 'Extract entities & threat indicators' },
    { id: 'tone_analysis', label: 'Tone Analysis', icon: <MessageSquare className="w-3.5 h-3.5" />, desc: 'Classify rhetorical tone' },
];

export default function AISynthesisPanel() {
    const { aiPanelOpen, setAIPanelOpen, aiInputText, setAIInputText, aiMode, setAIMode } = useUIStore();
    const { output, isStreaming, error, synthesize, abort, reset } = useAI();
    const outputRef = useRef<HTMLDivElement>(null);
    const [copied, setCopied] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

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

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        // Read as text for now; PDF extraction happens on backend
        const text = await file.text();
        setAIInputText(text);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(2,6,23,0.8)', backdropFilter: 'blur(4px)' }}>
            <div
                className="w-full max-w-2xl rounded-2xl overflow-hidden animate-fade-in flex flex-col"
                style={{ background: '#0F172A', border: '1px solid #334155', maxHeight: '85vh', boxShadow: '0 25px 50px rgba(0,0,0,0.5)' }}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: '1px solid #1E293B' }}>
                    <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg" style={{ background: 'rgba(16,185,129,0.1)' }}>
                            <Brain className="w-4 h-4 text-emerald-500" />
                        </div>
                        <div>
                            <h2 className="text-sm font-bold text-slate-200">AI Synthesis Engine</h2>
                            <p className="text-[10px] text-slate-500">Local Ollama — No external API calls</p>
                        </div>
                    </div>
                    <button onClick={() => setAIPanelOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer">
                        <X className="w-4 h-4 text-slate-400" />
                    </button>
                </div>

                {/* Mode selector */}
                <div className="px-5 py-3 flex gap-1.5" style={{ borderBottom: '1px solid #1E293B' }}>
                    {modes.map((m) => (
                        <button
                            key={m.id}
                            onClick={() => setAIMode(m.id)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] transition-all cursor-pointer ${aiMode === m.id ? 'text-emerald-400 font-medium' : 'text-slate-500 hover:text-slate-300'
                                }`}
                            style={aiMode === m.id ? { background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.15)' } : { border: '1px solid transparent' }}
                            title={m.desc}
                        >
                            {m.icon}
                            {m.label}
                        </button>
                    ))}
                </div>

                {/* Input */}
                <div className="px-5 py-3 flex-shrink-0">
                    <div className="relative">
                        <textarea
                            value={aiInputText}
                            onChange={(e) => setAIInputText(e.target.value)}
                            placeholder="Paste text, intelligence report, or foreign language content for analysis..."
                            rows={4}
                            className="w-full px-3 py-2.5 rounded-lg text-sm text-slate-200 placeholder:text-slate-600 outline-none resize-none transition-all focus:ring-1 focus:ring-emerald-500/30"
                            style={{ background: '#1E293B', border: '1px solid #334155' }}
                        />
                        <div className="absolute bottom-2 right-2 flex items-center gap-1">
                            <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".txt,.pdf,.md" className="hidden" />
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="p-1.5 rounded hover:bg-slate-700 transition-colors cursor-pointer"
                                title="Upload document"
                            >
                                <Upload className="w-3.5 h-3.5 text-slate-500" />
                            </button>
                        </div>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                        <span className="text-[10px] text-slate-600">{aiInputText.length} characters</span>
                        <div className="flex gap-2">
                            {isStreaming && (
                                <button onClick={abort} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-red-400 cursor-pointer" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
                                    <StopCircle className="w-3.5 h-3.5" /> Stop
                                </button>
                            )}
                            <button
                                onClick={handleSubmit}
                                disabled={!aiInputText.trim() || isStreaming}
                                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium text-white transition-all disabled:opacity-40 cursor-pointer"
                                style={{ background: isStreaming ? '#334155' : 'linear-gradient(135deg, #10B981, #059669)' }}
                            >
                                {isStreaming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                                {isStreaming ? 'Analyzing...' : 'Analyze'}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Output */}
                {(output || error) && (
                    <div className="flex-1 min-h-0 flex flex-col px-5 pb-4">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-medium">
                                {isStreaming ? '● Streaming response...' : '✓ Analysis complete'}
                            </span>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={handleCopy}
                                    disabled={isStreaming}
                                    className="flex items-center gap-1 px-2 py-1 rounded text-[10px] text-slate-400 hover:text-slate-200 transition-colors disabled:opacity-40 cursor-pointer"
                                >
                                    <Copy className="w-3 h-3" />
                                    {copied ? 'Copied!' : 'Copy'}
                                </button>
                                <button
                                    disabled={isStreaming}
                                    className="flex items-center gap-1 px-2 py-1 rounded text-[10px] text-emerald-400 hover:bg-emerald-500/10 transition-colors disabled:opacity-40 cursor-pointer"
                                >
                                    <Save className="w-3 h-3" /> Save to Case
                                </button>
                            </div>
                        </div>
                        <div
                            ref={outputRef}
                            className="flex-1 overflow-y-auto rounded-lg p-4 text-sm text-slate-300 leading-relaxed whitespace-pre-wrap"
                            style={{ background: '#1E293B', border: '1px solid #334155', minHeight: '120px', maxHeight: '300px' }}
                        >
                            {error ? (
                                <div className="text-red-400 text-xs">{error}</div>
                            ) : (
                                <span className={isStreaming ? 'streaming-cursor' : ''}>{output}</span>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
