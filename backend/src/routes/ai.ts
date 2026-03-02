import type { FastifyInstance } from 'fastify';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { ollamaChat, ollamaListModels } from '../lib/ollamaClient.js';

const SYSTEM_PROMPTS: Record<string, string> = {
    summarize: 'You are an intelligence analyst. Summarize the following in 3–5 concise sentences focused on key actors, locations, events, and threat indicators. Return only the summary.',
    translate: 'Translate the following text to English, then summarize in 3–5 sentences focused on threat-relevant information. Return translation then summary.',
    threat_extract: 'Extract all named entities and threat indicators. Return a structured list: Persons | Organizations | Locations | Dates | Threat Indicators. Be concise.',
    tone_analysis: 'Classify the rhetorical tone as one of: Neutral | Inflammatory | Incitement | Propaganda. Provide one sentence of justification. Return classification and justification only.',
};

export async function aiRoutes(app: FastifyInstance) {
    // Auth enforcement removed for seamless access


    // Synthesize with streaming SSE
    app.post('/synthesize', async (request, reply) => {
        const { text, mode, model } = request.body as {
            text: string;
            mode: string;
            model?: string;
        };

        if (!text || !mode) {
            return reply.status(400).send({ error: 'text and mode are required' });
        }

        const systemPrompt = SYSTEM_PROMPTS[mode];
        if (!systemPrompt) {
            return reply.status(400).send({ error: `Invalid mode: ${mode}` });
        }

        const selectedModel = model || process.env.OLLAMA_DEFAULT_MODEL || 'llama3:8b';

        try {
            const response = await ollamaChat(selectedModel, [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: text },
            ], true);

            // Stream SSE to client
            reply.raw.writeHead(200, {
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
                'Access-Control-Allow-Origin': '*',
            });

            const reader = response.body?.getReader();
            if (!reader) {
                reply.raw.end('data: {"error": "No response stream"}\n\n');
                return;
            }

            const decoder = new TextDecoder();
            let buffer = '';

            try {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;

                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split('\n');
                    buffer = lines.pop() || '';

                    for (const line of lines) {
                        if (!line.trim()) continue;
                        try {
                            const parsed = JSON.parse(line);
                            if (parsed.message?.content) {
                                reply.raw.write(`data: ${JSON.stringify({ token: parsed.message.content })}\n\n`);
                            }
                            if (parsed.done) {
                                reply.raw.write('data: [DONE]\n\n');
                            }
                        } catch {
                            // Skip malformed lines
                        }
                    }
                }
            } catch (err) {
                reply.raw.write(`data: ${JSON.stringify({ error: 'Stream interrupted' })}\n\n`);
            }

            reply.raw.end();
        } catch (err) {
            return reply.status(500).send({ error: 'Ollama request failed. Is Ollama running?' });
        }
    });

    // Upload PDF and extract text
    app.post('/upload', async (request, reply) => {
        const data = await request.file();
        if (!data) {
            return reply.status(400).send({ error: 'No file uploaded' });
        }

        try {
            const buffer = await data.toBuffer();
            // Handle different pdf-parse export styles
            const pdfParseModule = await import('pdf-parse');
            const pdfParse = (pdfParseModule as any).default || pdfParseModule;
            const pdfData = await pdfParse(buffer);
            return reply.send({ text: pdfData.text, pages: pdfData.numpages });
        } catch (err) {
            return reply.status(400).send({ error: 'Failed to parse PDF' });
        }
    });

    // List available models
    app.get('/models', async (_request, reply) => {
        try {
            const models = await ollamaListModels();
            return reply.send({ models });
        } catch (err) {
            return reply.status(500).send({ error: 'Failed to fetch Ollama models' });
        }
    });
}
