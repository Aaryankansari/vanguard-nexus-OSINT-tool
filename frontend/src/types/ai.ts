export type SynthesisMode = 'summarize' | 'translate' | 'threat_extract' | 'tone_analysis';

export interface SynthesisRequest {
    mode: SynthesisMode;
    text: string;
    model?: string;
}

export interface OllamaModel {
    name: string;
    size: number;
    modified_at: string;
}

export interface AIResult {
    id: string;
    mode: SynthesisMode;
    input_preview: string;
    output: string;
    model: string;
    created_at: string;
}
