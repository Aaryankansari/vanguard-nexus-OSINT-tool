import { useState, useCallback, useRef } from 'react';
import type { SynthesisMode } from '@/types/ai';
import { API_BASE } from '@/lib/utils';

export function useAI() {
    const [output, setOutput] = useState('');
    const [isStreaming, setIsStreaming] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const abortRef = useRef<AbortController | null>(null);

    const synthesize = useCallback(async (text: string, mode: SynthesisMode, model?: string) => {
        setOutput('');
        setError(null);
        setIsStreaming(true);

        abortRef.current = new AbortController();

        try {
            const response = await fetch(`${API_BASE}/ai/synthesize`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ text, mode, model }),
                signal: abortRef.current.signal,
            });

            if (!response.ok) {
                throw new Error(`AI request failed: ${response.statusText}`);
            }

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();

            if (!reader) throw new Error('No response stream');

            let buffer = '';
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.slice(6);
                        if (data === '[DONE]') continue;
                        try {
                            const parsed = JSON.parse(data);
                            if (parsed.token) {
                                setOutput((prev) => prev + parsed.token);
                            }
                            if (parsed.error) {
                                setError(parsed.error);
                            }
                        } catch {
                            setOutput((prev) => prev + data);
                        }
                    }
                }
            }
        } catch (err: unknown) {
            if (err instanceof Error && err.name !== 'AbortError') {
                setError(err.message);
            }
        } finally {
            setIsStreaming(false);
        }
    }, []);

    const abort = useCallback(() => {
        abortRef.current?.abort();
        setIsStreaming(false);
    }, []);

    const reset = useCallback(() => {
        setOutput('');
        setError(null);
        setIsStreaming(false);
    }, []);

    return { output, isStreaming, error, synthesize, abort, reset };
}
