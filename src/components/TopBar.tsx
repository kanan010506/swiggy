import { Coins, MapPin, RotateCcw, Sparkles } from 'lucide-react';
import type { McpStatus } from '../api/mcpClient';
import type { Hostel, Student } from '../types/squad';

interface TopBarProps {
  students: Student[];
  currentStudent: Student;
  onSelectStudent: (studentId: string) => void;
  hostels: Hostel[];
  activeHostel: Hostel;
  onSelectHostel: (hostelId: string) => void;
  mcpStatus: McpStatus;
  onResetDemo: () => void;
}

export function TopBar({
  students,
  currentStudent,
  onSelectStudent,
  hostels,
  activeHostel,
  onSelectHostel,
  mcpStatus,
  onResetDemo,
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
                <span
                  title={mcpStatus.reason}
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    mcpStatus.mode === 'live'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      mcpStatus.mode === 'live' ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}
                  />
                  {mcpStatus.mode === 'live' ? 'Live MCP' : 'Mock'}
                </span>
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
              title="Reset demo data"
              className="rounded-full border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex items-center gap-2">
          <div className="flex flex-1 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            <span className="text-[11px] font-semibold text-slate-500">You:</span>
            <select
              aria-label="Select demo student"
              value={currentStudent.id}
              onChange={(e) => onSelectStudent(e.target.value)}
              className="w-full bg-transparent text-xs font-semibold text-slate-900 focus:outline-none"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.room})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#FF5200]" />
            <select
              aria-label="Select hostel"
              value={activeHostel.id}
              onChange={(e) => onSelectHostel(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-900 focus:outline-none"
            >
              {hostels.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.shortName}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  );
}
