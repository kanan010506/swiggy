import { AlertCircle, Coins, Link2, LogOut, MapPin, RotateCcw, Sparkles, X } from 'lucide-react';
import type { McpStatus } from '../api/mcpClient';
import type { Hostel, Student } from '../types/squad';

interface TopBarProps {
  currentStudent: Student;
  activeHostel: Hostel;
  mcpStatus: McpStatus;
  connectingSwiggy: boolean;
  mcpError: string | null;
  onDismissMcpError: () => void;
  onConnectSwiggy: () => void;
  onDisconnectSwiggy: () => void;
  onResetDemo: () => void;
  onLogout: () => void;
}

export function TopBar({
  currentStudent,
  activeHostel,
  mcpStatus,
  connectingSwiggy,
  mcpError,
  onDismissMcpError,
  onConnectSwiggy,
  onDisconnectSwiggy,
  onResetDemo,
  onLogout,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-md px-4 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FF5200] text-white shadow-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold tracking-tight text-slate-900">
                  SquadCart
                </span>
                {mcpStatus.mode === 'live' ? (
                  <button
                    type="button"
                    onClick={onDisconnectSwiggy}
                    title="Connected to Swiggy MCP (click to disconnect)"
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 transition hover:bg-emerald-200"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Live MCP
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={connectingSwiggy}
                    onClick={onConnectSwiggy}
                    title={mcpStatus.reason}
                    className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#FF5200] transition hover:bg-[#FF5200] hover:text-white disabled:opacity-60"
                  >
                    <Link2 className="h-2.5 w-2.5" />
                    {connectingSwiggy ? 'Connecting...' : 'Connect Swiggy'}
                  </button>
                )}
              </div>
              <p className="text-[11px] font-medium text-slate-500">TIET Patiala · Foodies</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div
              className="flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-[#FF5200]"
              title="DineCash Rewards"
            >
              <Coins className="h-3.5 w-3.5" />
              <span>{currentStudent.dineCash}</span>
            </div>
            <button
              type="button"
              onClick={onResetDemo}
              title="Reset demo squads"
              className="rounded-full border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onLogout}
              title="Log out"
              aria-label="Log out"
              className="rounded-full border border-slate-200 p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-[10px] font-extrabold text-[#FF5200]">
              {currentStudent.avatarInitials}
            </span>
            <span className="truncate text-xs font-bold text-slate-900">
              {currentStudent.name}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            <MapPin className="h-3.5 w-3.5 text-[#FF5200]" />
            <span className="text-xs font-semibold text-slate-900">
              {activeHostel.shortName}
            </span>
          </div>
        </div>

        {mcpError && (
          <div className="mt-2 flex items-start justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-800">
            <div className="flex items-start gap-1.5">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
              <span>
                <strong>Swiggy OAuth error:</strong> {mcpError}
              </span>
            </div>
            <button
              type="button"
              aria-label="Dismiss OAuth error"
              onClick={onDismissMcpError}
              className="rounded p-0.5 text-rose-500 hover:bg-rose-100 hover:text-rose-800"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
