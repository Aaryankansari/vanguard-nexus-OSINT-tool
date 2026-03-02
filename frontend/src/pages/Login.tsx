import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Shield, Eye, AlertTriangle } from 'lucide-react';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { signIn } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await signIn(email, password);
            navigate('/');
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Authentication failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{ background: '#020617' }}>
            {/* Background grid effect */}
            <div className="absolute inset-0 opacity-[0.03]"
                style={{
                    backgroundImage: `linear-gradient(rgba(16,185,129,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.3) 1px, transparent 1px)`,
                    backgroundSize: '60px 60px',
                }}
            />
            {/* Radial glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full"
                style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.06) 0%, transparent 70%)' }}
            />

            <div className="relative z-10 w-full max-w-md px-6">
                {/* Logo area */}
                <div className="text-center mb-8 animate-fade-in">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
                        style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(16,185,129,0.05))', border: '1px solid rgba(16,185,129,0.2)' }}
                    >
                        <Shield className="w-8 h-8 text-emerald-500" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-100">VANGUARD NEXUS</h1>
                    <p className="text-sm text-slate-500 mt-1 tracking-widest uppercase">OSINT Intelligence Platform</p>
                </div>

                {/* Login form */}
                <div className="rounded-xl p-6" style={{ background: '#0F172A', border: '1px solid #334155' }}>
                    <div className="flex items-center gap-2 mb-6 px-3 py-2 rounded-lg" style={{ background: '#1E293B' }}>
                        <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                        <span className="text-xs text-slate-400">Authorized personnel only. All access is logged.</span>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Email</label>
                            <input
                                id="login-email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-3 py-2.5 rounded-lg text-sm text-slate-200 placeholder:text-slate-600 outline-none transition-all focus:ring-1 focus:ring-emerald-500/50"
                                style={{ background: '#1E293B', border: '1px solid #334155' }}
                                placeholder="admin@vanguard.nexus"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-400 mb-1.5 uppercase tracking-wider">Password</label>
                            <div className="relative">
                                <input
                                    id="login-password"
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-3 py-2.5 rounded-lg text-sm text-slate-200 placeholder:text-slate-600 outline-none transition-all focus:ring-1 focus:ring-emerald-500/50"
                                    style={{ background: '#1E293B', border: '1px solid #334155' }}
                                    placeholder="••••••••••••"
                                    required
                                />
                                <Eye className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-600" />
                            </div>
                        </div>

                        {error && (
                            <div className="px-3 py-2 rounded-lg text-xs text-red-400" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
                                {error}
                            </div>
                        )}

                        <button
                            id="login-submit"
                            type="submit"
                            disabled={loading}
                            className="w-full py-2.5 rounded-lg text-sm font-semibold text-white transition-all hover:shadow-lg disabled:opacity-50 cursor-pointer"
                            style={{
                                background: loading ? '#334155' : 'linear-gradient(135deg, #10B981, #059669)',
                                boxShadow: loading ? 'none' : '0 0 20px rgba(16,185,129,0.2)',
                            }}
                        >
                            {loading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    AUTHENTICATING
                                </span>
                            ) : (
                                'ACCESS PLATFORM'
                            )}
                        </button>
                    </form>
                </div>

                <p className="text-center text-xs text-slate-600 mt-6">
                    Vanguard Nexus v2.0 — No external AI — Local inference only
                </p>
            </div>
        </div>
    );
}
