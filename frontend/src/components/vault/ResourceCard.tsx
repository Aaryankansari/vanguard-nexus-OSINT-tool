import type { VaultResource } from '@/types/vault';
import { getProxyUrl } from '@/lib/utils';
import { Globe, FileText, Database, Shield, Bookmark, Circle } from 'lucide-react';
import { useSaveToCase } from '@/hooks/useCases';
import { useState } from 'react';

interface Props {
    resource: VaultResource;
}

export default function ResourceCard({ resource }: Props) {
    const { mutate: saveToCase, isPending } = useSaveToCase();
    const [isSaved, setIsSaved] = useState(false);

    const statusColor = {
        active: 'bg-emerald-500 shadow-[0_0_8px_#10b981] animate-pulse',
        dead: 'bg-red-500 shadow-[0_0_8px_#ef4444]',
        unchecked: 'bg-slate-700',
    };

    const typeIcon = {
        Website: <Globe className="w-3.5 h-3.5" />,
        PDF: <FileText className="w-3.5 h-3.5" />,
        API: <Database className="w-3.5 h-3.5" />,
        Tactics: <Shield className="w-3.5 h-3.5" />,
    }[resource.source_type || 'Website'] || <Globe className="w-3.5 h-3.5" />;

    const handleSave = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        saveToCase({
            item_type: 'resource',
            item_id: resource.id,
            label: resource.title,
            notes: `Category: ${resource.category}`,
        }, {
            onSuccess: () => {
                setIsSaved(true);
                setTimeout(() => setIsSaved(false), 2000);
            }
        });
    };

    return (
        <div className="group/res relative">
            <a
                href={getProxyUrl(resource.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-3 py-2 rounded border border-transparent hover:border-slate-800/50 hover:bg-slate-900/40 transition-all font-mono animate-fade-in group-hover/res:translate-x-1"
            >
                <div className="flex items-center gap-3 min-w-0 pr-10">
                    <div className="text-slate-600 group-hover/res:text-emerald-500 transition-colors">
                        {typeIcon}
                    </div>
                    <div className="flex flex-col min-w-0">
                        <span className="text-[10px] font-black text-slate-400 group-hover/res:text-emerald-400 transition-colors truncate uppercase tracking-tight">
                            {resource.title}
                        </span>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[8px] font-bold text-slate-700 uppercase tracking-widest">
                                CID: {resource.id.slice(0, 8)}
                            </span>
                            <span className="text-[8px] font-bold text-slate-800 uppercase tracking-widest">
                                // {resource.source_type}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-3 pr-2">
                    <div
                        className={`w-1.5 h-1.5 rounded-full transition-all ${statusColor[resource.link_status]}`}
                        title={`Link Status: ${resource.link_status}`}
                    />
                </div>
            </a>

            <button
                onClick={handleSave}
                disabled={isPending || isSaved}
                className={`absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md transition-all opacity-0 group-hover/res:opacity-100 ${isSaved ? 'text-amber-500' : 'text-slate-700 hover:text-amber-400 hover:bg-slate-950 border border-transparent hover:border-slate-800'
                    }`}
                title="Archive Node"
            >
                <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-500' : ''}`} />
            </button>
        </div>
    );
}
