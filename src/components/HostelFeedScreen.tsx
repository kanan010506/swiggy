import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Flame,
  MapPin,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { fetchRestaurants, type RestaurantDto } from '../api/mcpClient';
import { getSubtotal } from '../store/localSquadStore';
import type { Hostel, SquadOrder, Student } from '../types/squad';

interface HostelFeedScreenProps {
  hostel: Hostel;
  currentStudent: Student;
  students: Student[];
  orders: SquadOrder[];
  onOpenOrder: (orderId: string) => void;
  onCreateOrder: (restaurant: RestaurantDto) => void;
}

function formatTimeLeft(expiresAt: number, now: number): string {
  const diffMs = Math.max(0, expiresAt - now);
  const mins = Math.ceil(diffMs / 60_000);
  if (mins <= 1) return '1m left';
  return `${mins}m left`;
}

function formatGateDropSlot(expiresAt: number): string {
  const targetMs = expiresAt + 20 * 60_000;
  const roundedMs = Math.ceil(targetMs / (5 * 60_000)) * (5 * 60_000);
  return new Date(roundedMs).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function HostelFeedScreen({
  hostel,
  currentStudent,
  students,
  orders,
  onOpenOrder,
  onCreateOrder,
}: HostelFeedScreenProps) {
  const [now, setNow] = useState(Date.now());
  const [showPicker, setShowPicker] = useState(false);
  const [restaurants, setRestaurants] = useState<RestaurantDto[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingRestaurants, setLoadingRestaurants] = useState(false);
  const [dataSource, setDataSource] = useState<'live' | 'mock'>('mock');

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!showPicker) return;
    let cancelled = false;
    setLoadingRestaurants(true);
    fetchRestaurants(hostel.addressId, searchQuery)
      .then((res) => {
        if (!cancelled) {
          setRestaurants(res.restaurants);
          setDataSource(res.source);
        }
      })
      .catch(() => {
        if (!cancelled) setRestaurants([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingRestaurants(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showPicker, hostel.addressId, searchQuery]);

  const openOrders = orders.filter((o) => o.status === 'open');
  const activeOrders = orders.filter((o) => o.status !== 'open');

  return (
    <div className="space-y-4 pb-8">
      {/* Hostel Drop Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-[#FF5200] to-[#ff7635] p-4 text-white shadow-md">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm">
              <MapPin className="h-3 w-3" />
              <span>1 Drop Point · {hostel.dropPoint}</span>
            </div>
            <h1 className="mt-2 text-xl font-extrabold leading-tight">
              Pool orders, beat the ₹200 min
            </h1>
            <p className="mt-1 text-xs text-orange-50">
              Join a live squad order below or start one for {hostel.shortName}. Delivery fee splits equally!
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowPicker(true)}
          className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#FF5200] shadow-sm transition active:scale-[0.99]"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          Start a Squad Order
        </button>
      </div>

      {/* Open Squad Orders */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <Flame className="h-4 w-4 text-[#FF5200]" />
            Open Squad Orders ({openOrders.length})
          </h2>
          <span className="text-[11px] font-medium text-emerald-600">
            ● Live across tabs
          </span>
        </div>

        {openOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No open squad orders in {hostel.shortName} right now
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Start one above and your hostel mates will see it live!
            </p>
          </div>
        ) : (
          openOrders.map((order) => {
            const subtotal = getSubtotal(order);
            const pct = Math.min(100, Math.round((subtotal / order.minOrderAmount) * 100));
            const remaining = Math.max(0, order.minOrderAmount - subtotal);
            const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
            const unlocked = remaining === 0;
            const memberStudents = order.memberIds.map((id) => {
              const found = students.find((s) => s.id === id);
              return (
                found ?? {
                  id,
                  name: 'Student',
                  avatarInitials: 'ST',
                }
              );
            });
            const projectedCount = order.memberIds.includes(currentStudent.id)
              ? Math.max(1, order.memberIds.length)
              : order.memberIds.length + 1;
            const splitDelivery = Math.round(order.deliveryFee / projectedCount);
            const deliverySaved = Math.max(0, order.deliveryFee - splitDelivery);
            const dropSlot = formatGateDropSlot(order.expiresAt);

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-orange-200"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {order.restaurantName}
                    </h3>
                    <p className="text-xs text-slate-500">{order.restaurantCuisine}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                      <Clock className="h-3 w-3 text-[#FF5200]" />
                      {formatTimeLeft(order.expiresAt, now)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                      <MapPin className="h-3 w-3 text-[#FF5200]" />
                      Gate drop {dropSlot}
                    </span>
                  </div>
                </div>

                {/* Progress Bar + Unlock Hint */}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className={unlocked ? 'text-emerald-600' : 'text-slate-800'}>
                      ₹{subtotal} / ₹{order.minOrderAmount}
                    </span>
                    <span className={unlocked ? 'text-emerald-600' : 'text-[#FF5200]'}>
                      {unlocked ? 'Minimum unlocked!' : `₹${remaining} away`}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        unlocked ? 'bg-emerald-500' : 'bg-[#FF5200]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-slate-600">
                    {unlocked
                      ? 'Minimum unlocked — ready to split & confirm!'
                      : `Add a ₹${remaining} item to unlock`}
                  </p>
                </div>

                {/* Delivery Savings Callout */}
                <div className="mt-2.5 flex items-center justify-between rounded-xl bg-emerald-50/70 px-2.5 py-1.5 text-[11px]">
                  <span className="font-medium text-slate-700">
                    Delivery:{' '}
                    <span className="line-through text-slate-400">₹{order.deliveryFee}</span>{' '}
                    <strong className="text-emerald-700">₹{splitDelivery}/student</strong>
                  </span>
                  <span className="font-bold text-emerald-700">
                    Save ₹{deliverySaved}
                  </span>
                </div>

                {/* Avatars + Meta + Closer Bonus */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2.5">
                    <div className="flex items-center">
                      {memberStudents.slice(0, 4).map((m) => (
                        <span
                          key={m.id}
                          title={m.name}
                          className="-ml-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-orange-100 text-[10px] font-bold text-[#FF5200] first:ml-0"
                        >
                          {m.avatarInitials}
                        </span>
                      ))}
                      {memberStudents.length > 4 && (
                        <span className="-ml-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-[10px] font-bold text-slate-700">
                          +{memberStudents.length - 4}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-medium">
                      <ShoppingBag className="h-3.5 w-3.5 text-slate-400" />
                      {itemCount} {itemCount === 1 ? 'item' : 'items'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      {order.memberIds.length}
                    </span>
                  </div>
                  {!unlocked ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                      <Zap className="h-3 w-3" />+{order.closerBonusPoints} DineCash closer bonus
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <Zap className="h-3 w-3" />
                      Closer: {order.closerStudentName?.split(' ')[0]}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenOrder(order.id)}
                  className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#FF5200]"
                >
                  Join & Add Items
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })
        )}
      </section>

      {/* Active / Confirmed Orders */}
      {activeOrders.length > 0 && (
        <section className="space-y-2.5 pt-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Active Deliveries ({activeOrders.length})
          </h2>
          {activeOrders.map((order) => (
            <button
              key={order.id}
              type="button"
              onClick={() => onOpenOrder(order.id)}
              className="flex w-full items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-left transition hover:bg-emerald-50"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{order.restaurantName}</p>
                <p className="text-xs font-medium text-emerald-700">
                  Status: {order.status.replace(/_/g, ' ').toUpperCase()} · {order.dropPoint}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-emerald-700" />
            </button>
          ))}
        </section>
      )}

      {/* Start a Squad Order Modal */}
      {showPicker && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs sm:items-center">
          <div className="max-h-[85vh] w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Pick a Campus Restaurant
                </h2>
                <p className="text-[11px] text-slate-500">
                  Delivering to {hostel.dropPoint} · Source: {dataSource.toUpperCase()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPicker(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4">
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search chai, rolls, pizza, paratha..."
                  className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <div className="mt-3 max-h-[55vh] space-y-2.5 overflow-y-auto pr-1">
                {loadingRestaurants ? (
                  <p className="py-8 text-center text-xs font-medium text-slate-500">
                    Fetching restaurants via Swiggy MCP...
                  </p>
                ) : restaurants.length === 0 ? (
                  <p className="py-8 text-center text-xs font-medium text-slate-500">
                    No restaurants matched "{searchQuery}".
                  </p>
                ) : (
                  restaurants.map((rest) => (
                    <button
                      key={rest.id}
                      type="button"
                      onClick={() => {
                        setShowPicker(false);
                        onCreateOrder(rest);
                      }}
                      className="flex w-full items-center justify-between rounded-2xl border border-slate-200 p-3.5 text-left transition hover:border-[#FF5200] hover:bg-orange-50/40"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900">{rest.name}</h3>
                          {rest.promoTag && (
                            <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-[#FF5200]">
                              {rest.promoTag}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {rest.cuisines.join(', ')}
                        </p>
                        <div className="mt-1.5 flex items-center gap-3 text-[11px] font-semibold text-slate-600">
                          <span className="inline-flex items-center gap-0.5 text-emerald-700">
                            <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
                            {rest.rating}
                          </span>
                          <span>{rest.deliveryTimeMins} mins</span>
                          <span>₹{rest.deliveryFee} delivery</span>
                        </div>
                      </div>
                      <span className="rounded-xl bg-[#FF5200] px-3 py-1.5 text-xs font-bold text-white">
                        Start
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
