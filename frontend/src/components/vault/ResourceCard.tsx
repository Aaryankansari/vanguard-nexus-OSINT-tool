import type { VaultResource } from '@/types/vault';
import { getProxyUrl } from '@/lib/utils';
import { ExternalLink, CheckCircle2, XCircle, Clock, Bookmark } from 'lucide-react';

interface Props {
    resource: VaultResource;
}

export default function ResourceCard({ resource }: Props) {
    const statusIcon = {
        active: <CheckCircle2 className="w-3 h-3 text-emerald-400" />,
        dead: <XCircle className="w-3 h-3 text-red-400" />,
        unchecked: <Clock className="w-3 h-3 text-slate-500" />,
    };

    return (
        <div className="group p-2.5 rounded-lg transition-all hover:bg-slate-800/40 cursor-default" style={{ background: '#1E293B', border: '1px solid rgba(51,65,85,0.5)' }}>
            <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                        {statusIcon[resource.link_status]}
                        <span className="text-xs font-medium text-slate-200 truncate">{resource.title}</span>
                    </div>
                    {resource.description && (
                        <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2 mb-1.5">{resource.description}</p>
                    )}
                    <div className="flex items-center gap-1 flex-wrap">
                        <span className="text-[10px] px-1.5 py-0.5 rounded text-slate-400" style={{ background: '#334155' }}>
                            {resource.source_type}
                        </span>
                        {resource.threat_tags?.map((tag) => (
                            <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded text-amber-400/80" style={{ background: 'rgba(245,158,11,0.08)' }}>
                                {tag}
                            </span>
                        ))}
                    </div>
                </div>
                <div className="flex flex-col items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <a
                        href={getProxyUrl(resource.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1 rounded hover:bg-slate-700 transition-colors"
                        title="Open resource"
                    >
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    </a>
                    <button className="p-1 rounded hover:bg-slate-700 transition-colors cursor-pointer" title="Save to Case Folder">
                        <Bookmark className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                </div>
            </div>
        </div>
    );
}
