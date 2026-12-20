import { ArrowLeft, CheckCircle2, MapPin, ShieldCheck, Users, Zap } from 'lucide-react';
import { computeOrderSplit } from '../store';
import type { SquadOrder, Student } from '../types/squad';

interface SplitPayScreenProps {
  order: SquadOrder;
  students: Student[];
  currentStudent: Student;
  onBack: () => void;
  onConfirmOrder: () => void;
}

export function SplitPayScreen({
  order,
  students,
  currentStudent,
  onBack,
  onConfirmOrder,
}: SplitPayScreenProps) {
  const split = computeOrderSplit(order, students);
  const meetsMin = split.itemsSubtotal >= order.minOrderAmount;

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Cart
        </button>
        <span className="text-xs font-bold text-slate-500">{order.restaurantName}</span>
      </div>

      {/* Bill Summary */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h1 className="text-base font-extrabold text-slate-900">Auto-Split Summary</h1>
        <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 text-[#FF5200]" />
          1 Hostel Gate Drop: {order.dropPoint}
        </p>

        <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Items Subtotal</span>
            <span className="font-semibold text-slate-900">₹{split.itemsSubtotal}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>
              Delivery Fee (split {split.participantCount} ways)
            </span>
            <span className="font-semibold text-slate-900">
              ₹{split.deliveryFee} (~₹{split.perPersonDelivery}/person)
            </span>
          </div>
          <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-extrabold text-slate-900">
            <span>Squad Grand Total</span>
            <span>₹{split.grandTotal}</span>
          </div>
        </div>
      </div>

      {/* Per-Person Breakdown */}
      <section className="space-y-2.5">
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <Users className="h-4 w-4 text-[#FF5200]" />
          Per-Person Share ({split.participantCount})
        </h2>

        {split.people.map((person) => {
          const isMe = person.studentId === currentStudent.id;
          return (
            <div
              key={person.studentId}
              className={`rounded-2xl border bg-white p-4 shadow-2xs ${
                isMe ? 'border-[#FF5200] ring-1 ring-orange-200' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-slate-900">
                      {person.studentName} {isMe && '(You)'}
                    </h3>
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                      {person.room}
                    </span>
                  </div>
                  {person.isCloser && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      <Zap className="h-3 w-3" />
                      Closer Bonus: +{order.closerBonusPoints} DineCash
                    </span>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-base font-extrabold text-[#FF5200]">
                    ₹{person.totalDue}
                  </p>
                  <p className="text-[10px] font-medium text-slate-500">
                    ₹{person.itemsSubtotal} + ₹{person.deliveryShare} del
                  </p>
                </div>
              </div>

              <ul className="mt-2.5 space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-600">
                {person.items.map((item) => (
                  <li key={item.id} className="flex justify-between">
                    <span>
                      {item.quantity}x {item.name}
                    </span>
                    <span className="font-semibold text-slate-800">
                      ₹{item.price * item.quantity}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      {!meetsMin && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
          Add ₹{order.minOrderAmount - split.itemsSubtotal} more in the cart to reach the ₹{order.minOrderAmount} restaurant minimum before confirming.
        </div>
      )}

      {/* Safety Notice */}
      <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-[11px] text-slate-600">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
        <span>
          Demo mode: Confirming simulates the Swiggy group order locally. No real payment or Swiggy checkout tool is called.
        </span>
      </div>

      {/* Sticky Bottom CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 p-3 backdrop-blur">
        <div className="mx-auto max-w-md">
          <button
            type="button"
            disabled={!meetsMin}
            onClick={onConfirmOrder}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5200] px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#e64a00] disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            <CheckCircle2 className="h-4 w-4" />
            {meetsMin
              ? `Confirm Squad Order · ₹${split.grandTotal}`
              : `Need ₹${order.minOrderAmount - split.itemsSubtotal} more to confirm`}
          </button>
        </div>
      </div>
    </div>
  );
}
