import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function getProxyUrl(url: string): string {
    const proxyBase = import.meta.env.VITE_PROXY_REDIRECT_URL;
    if (!proxyBase) return url;
    return `${proxyBase}?url=${encodeURIComponent(url)}`;
}

export function formatTimestamp(ts: string): string {
    const date = new Date(ts);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function truncateText(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength).trimEnd() + '…';
}

export const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export function severityColor(severity: string): string {
    switch (severity) {
        case 'low': return '#3B82F6';
        case 'medium': return '#F59E0B';
        case 'high': return '#F97316';
        case 'critical': return '#EF4444';
        default: return '#94A3B8';
    }
}

export function layerColor(layer: string): string {
    switch (layer) {
        case 'conflict': return '#EF4444';
        case 'cyber': return '#8B5CF6';
        case 'infrastructure': return '#F59E0B';
        case 'protest': return '#3B82F6';
        case 'cbrn': return '#10B981';
        default: return '#94A3B8';
    }
}
