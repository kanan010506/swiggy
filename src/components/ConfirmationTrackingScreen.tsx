import {
  CheckCircle2,
  ChefHat,
  KeyRound,
  MapPin,
  PackageCheck,
  Truck,
  Zap,
} from 'lucide-react';
import { computeOrderSplit } from '../store';
import type { SquadOrder, SquadOrderStatus, Student } from '../types/squad';

interface ConfirmationTrackingScreenProps {
  order: SquadOrder;
  students: Student[];
  currentStudent: Student;
  onAdvanceStatus: () => void;
  onBackToFeed: () => void;
}

const STAGES: Array<{
  key: SquadOrderStatus;
  label: string;
  sub: string;
  Icon: typeof CheckCircle2;
}> = [
  {
    key: 'placed',
    label: 'Squad Order Confirmed',
    sub: 'Sent to restaurant (simulated)',
    Icon: CheckCircle2,
  },
  {
    key: 'preparing',
    label: 'Kitchen Preparing',
    sub: 'All hostel items packed together',
    Icon: ChefHat,
  },
  {
    key: 'out_for_delivery',
    label: 'Rider On The Way',
    sub: 'Heading to TIET Patiala campus',
    Icon: Truck,
  },
  {
    key: 'at_gate',
    label: 'Arrived at Hostel Gate',
    sub: 'Show your 4-digit PIN to collect',
    Icon: PackageCheck,
  },
];

export function ConfirmationTrackingScreen({
  order,
  students,
  currentStudent,
  onAdvanceStatus,
  onBackToFeed,
}: ConfirmationTrackingScreenProps) {
  const split = computeOrderSplit(order, students);
  const currentStageIdx = Math.max(
    0,
    STAGES.findIndex((s) => s.key === order.status),
  );
  const isDelivered = order.status === 'at_gate';

  return (
    <div className="space-y-4 pb-10">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-500 p-4 text-white shadow-md">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-6 w-6" />
          <h1 className="text-lg font-extrabold">Squad Order Confirmed!</h1>
        </div>
        <p className="mt-1 text-xs text-emerald-50">
          {order.restaurantName} · {split.participantCount} students · ₹{split.grandTotal} total
        </p>
        <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white/20 px-3 py-1.5 text-xs font-bold backdrop-blur-xs">
          <MapPin className="h-3.5 w-3.5" />
          One Drop Point: {order.dropPoint}
        </div>
      </div>

      {/* Closer Bonus Callout */}
      {order.closerStudentName && (
        <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-600" />
            <span className="text-xs font-bold text-amber-900">
              Closer Bonus Awarded to {order.closerStudentName}
            </span>
          </div>
          <span className="rounded-full bg-amber-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
            +{order.closerBonusPoints} DineCash
          </span>
        </div>
      )}

      {/* Status Timeline */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Live Delivery Timeline</h2>
          {!isDelivered && (
            <button
              type="button"
              onClick={onAdvanceStatus}
              className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-[#FF5200]"
            >
              Simulate Next Stage →
            </button>
          )}
        </div>

        <ol className="mt-4 space-y-4">
          {STAGES.map((stage, idx) => {
            const done = idx <= currentStageIdx;
            const active = idx === currentStageIdx;
            const Icon = stage.Icon;
            return (
              <li key={stage.key} className="flex items-start gap-3">
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    done
                      ? active
                        ? 'bg-[#FF5200] text-white ring-4 ring-orange-100'
                        : 'bg-emerald-500 text-white'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs font-bold ${
                      done ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {stage.label}
                  </p>
                  <p className="text-[11px] text-slate-500">{stage.sub}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Collection Codes per Person */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <KeyRound className="h-4 w-4 text-[#FF5200]" />
          Gate Collection PINs
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Each student shows their personal PIN at {order.dropPoint} to pick up their bag.
        </p>

        <div className="mt-3 space-y-2">
          {split.people.map((person) => {
            const isMe = person.studentId === currentStudent.id;
            return (
              <div
                key={person.studentId}
                className={`flex items-center justify-between rounded-xl border p-3 ${
                  isMe
                    ? 'border-[#FF5200] bg-orange-50/50'
                    : 'border-slate-100 bg-slate-50'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    {person.studentName} {isMe && '(You)'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {person.items.length} {person.items.length === 1 ? 'item' : 'items'} · Paid ₹{person.totalDue}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-900 px-3 py-1.5 text-center font-mono text-sm font-extrabold tracking-widest text-white">
                  {person.collectionCode ?? '4821'}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <button
        type="button"
        onClick={onBackToFeed}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs font-extrabold text-slate-800 transition hover:bg-slate-50"
      >
        Back to Hostel Feed
      </button>
    </div>
  );
}
