import { AlertTriangle, CheckSquare, ClipboardList, Users, RefreshCw } from "lucide-react";

export function PulseStrip() {
  return (
    <div className="fixed top-16 left-[250px] right-0 h-12 bg-[var(--secondary)] border-b border-white/10 z-[99] flex items-center px-5 gap-8 overflow-hidden">
      <div className="flex items-center gap-1 whitespace-nowrap bg-[rgba(201,107,10,0.18)] px-2.5 py-1 rounded-full">
        <CheckSquare className="w-3.5 h-3.5 text-[var(--warning)]" strokeWidth={2.5} />
        <span className="text-xs font-medium text-[#E2E8F0]">3 GRNs awaiting PO match</span>
      </div>
      <div className="flex items-center gap-1 whitespace-nowrap bg-[rgba(192,57,43,0.18)] px-2.5 py-1 rounded-full">
        <AlertTriangle className="w-3.5 h-3.5 text-[var(--danger)] animate-pulse-glow" strokeWidth={2.5} />
        <span className="text-xs font-medium text-white">2 scheme claims overdue from principal</span>
      </div>
      <div className="flex items-center gap-1 whitespace-nowrap bg-[rgba(201,107,10,0.18)] px-2.5 py-1 rounded-full">
        <ClipboardList className="w-3.5 h-3.5 text-[var(--warning)]" strokeWidth={2.5} />
        <span className="text-xs font-medium text-[#E2E8F0]">4 POs pending principal confirmation</span>
      </div>
      <div className="flex items-center gap-1 whitespace-nowrap">
        <Users className="w-3.5 h-3.5 text-[#5B8DB8]" />
        <span className="text-xs font-medium text-[#8BAAD0]">7 active principals</span>
      </div>
      <div className="ml-auto text-xs text-[#64748B] flex items-center gap-1">
        <RefreshCw className="w-3 h-3" />
        Last synced: 2 min ago
      </div>
    </div>
  );
}
