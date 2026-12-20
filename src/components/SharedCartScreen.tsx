import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lock,
  MapPin,
  Minus,
  Plus,
  Sparkles,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import { fetchRestaurantMenu, syncCartPreview, type MenuItemDto } from '../api/mcpClient';
import { getSubtotal } from '../store/localSquadStore';
import type { SquadOrder, Student } from '../types/squad';

interface SharedCartScreenProps {
  order: SquadOrder;
  currentStudent: Student;
  onBack: () => void;
  onAddItem: (item: MenuItemDto) => void;
  onUpdateQty: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onProceedToSplit: () => void;
}

export function SharedCartScreen({
  order,
  currentStudent,
  onBack,
  onAddItem,
  onUpdateQty,
  onRemoveItem,
  onProceedToSplit,
}: SharedCartScreenProps) {
  const [menu, setMenu] = useState<MenuItemDto[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [menuSource, setMenuSource] = useState<'live' | 'mock'>('mock');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const isHost = order.creatorStudentId === currentStudent.id;

  useEffect(() => {
    let cancelled = false;
    setLoadingMenu(true);
    fetchRestaurantMenu(order.restaurantId)
      .then((res) => {
        if (!cancelled) {
          setMenu(res.items);
          setMenuSource(res.source);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingMenu(false);
      });
    return () => {
      cancelled = true;
    };
  }, [order.restaurantId]);

  // Sync cart preview with backend MCP layer whenever items change (read/cart only, never checkout)
  useEffect(() => {
    if (order.items.length === 0) return;
    const grouped = order.items.map((i) => ({ itemId: i.itemId, quantity: i.quantity }));
    void syncCartPreview(order.restaurantId, grouped);
  }, [order.restaurantId, order.items]);

  const subtotal = getSubtotal(order);
  const remaining = Math.max(0, order.minOrderAmount - subtotal);
  const pct = Math.min(100, Math.round((subtotal / order.minOrderAmount) * 100));
  const unlocked = remaining === 0;
  const totalItems = order.items.reduce((sum, i) => sum + i.quantity, 0);

  // Pick a smart nudge item from the menu that helps close the gap!
  const nudgeItem = useMemo(() => {
    if (unlocked || menu.length === 0) return null;
    const exactOrClose = menu
      .filter((m) => m.price >= remaining)
      .sort((a, b) => a.price - b.price)[0];
    return exactOrClose ?? menu.slice().sort((a, b) => a.price - b.price)[0];
  }, [menu, remaining, unlocked]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(menu.map((m) => m.category)));
    return ['All', ...cats];
  }, [menu]);

  const visibleMenu =
    selectedCategory === 'All'
      ? menu
      : menu.filter((m) => m.category === selectedCategory);

  return (
    <div className="space-y-4 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Feed
        </button>
        <div className="text-right">
          <p className="text-xs font-bold text-slate-900">{order.restaurantName}</p>
          <p className="inline-flex items-center gap-1 text-[11px] text-slate-500">
            <MapPin className="h-3 w-3 text-[#FF5200]" />
            {order.dropPoint}
          </p>
        </div>
      </div>

      {/* Minimum Progress + Nudge Banner */}
      <div
        className={`rounded-2xl border p-4 shadow-sm ${
          unlocked
            ? 'border-emerald-200 bg-emerald-50'
            : 'border-orange-200 bg-orange-50'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wide text-slate-700">
            Squad Minimum Progress
          </span>
          <span
            className={`text-sm font-extrabold ${
              unlocked ? 'text-emerald-700' : 'text-[#FF5200]'
            }`}
          >
            ₹{subtotal} / ₹{order.minOrderAmount}
          </span>
        </div>

        <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-white">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              unlocked ? 'bg-emerald-500' : 'bg-[#FF5200]'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        {unlocked ? (
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Minimum unlocked! Ready to split & confirm.</span>
            </div>
            {order.closerStudentName && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                <Zap className="h-3 w-3" />
                {order.closerStudentName.split(' ')[0]} +{order.closerBonusPoints} DineCash
              </span>
            )}
          </div>
        ) : (
          <div className="mt-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-800">
                ₹{remaining} away from the minimum
                {nudgeItem ? ` — add ${nudgeItem.name} (₹${nudgeItem.price})?` : '!'}
              </span>
              {nudgeItem && (
                <button
                  type="button"
                  onClick={() => onAddItem(nudgeItem)}
                  className="shrink-0 rounded-lg bg-[#FF5200] px-2.5 py-1 text-[11px] font-bold text-white shadow-xs hover:bg-[#e64a00]"
                >
                  + Add ₹{nudgeItem.price}
                </button>
              )}
            </div>
            <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800">
              <Zap className="h-3.5 w-3.5 text-amber-600" />
              Closer Bonus: +{order.closerBonusPoints} DineCash for whoever pushes it over ₹{order.minOrderAmount}!
            </p>
          </div>
        )}
      </div>

      {/* Live Shared Cart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <Users className="h-4 w-4 text-[#FF5200]" />
            Shared Squad Cart ({totalItems})
          </h2>
          <span className="text-[11px] font-medium text-slate-500">
            Adding as <strong className="text-slate-800">{currentStudent.name.split(' ')[0]}</strong>
            {isHost && (
              <span className="ml-1 rounded-full bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-[#FF5200]">
                Host
              </span>
            )}
          </span>
        </div>

        {order.items.length === 0 ? (
          <p className="mt-3 rounded-xl bg-slate-50 p-3 text-center text-xs text-slate-500">
            Cart is empty. Pick items from the menu below!
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {order.items.map((item) => {
              const isMine = item.addedBy === currentStudent.id;
              const isConfirming = confirmRemoveId === item.id;
              return (
                <li
                  key={item.id}
                  className="py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-block h-2.5 w-2.5 shrink-0 rounded-xs border ${
                            item.isVeg
                              ? 'border-emerald-600 bg-emerald-500'
                              : 'border-rose-600 bg-rose-500'
                          }`}
                        />
                        <p className="truncate text-xs font-bold text-slate-900">
                          {item.name}
                        </p>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Added by{' '}
                        <span className={isMine ? 'font-bold text-[#FF5200]' : 'font-semibold text-slate-700'}>
                          {isMine ? 'You' : item.addedByName.split(' ')[0]}
                        </span>{' '}
                        · ₹{item.price} each
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {isMine ? (
                        <div className="flex items-center gap-1">
                          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50">
                            <button
                              type="button"
                              aria-label={`Decrease ${item.name}`}
                              onClick={() => onUpdateQty(item.id, -1)}
                              className="p-1.5 text-slate-600 hover:text-[#FF5200]"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-[20px] text-center text-xs font-bold text-slate-900">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase ${item.name}`}
                              onClick={() => onUpdateQty(item.id, 1)}
                              className="p-1.5 text-slate-600 hover:text-[#FF5200]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${item.name}`}
                            title="Remove your item"
                            onClick={() => onRemoveItem(item.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <span
                            title={`Added by ${item.addedByName}`}
                            aria-label={`Added by ${item.addedByName}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600"
                          >
                            <Lock className="h-3 w-3 text-slate-400" />
                            Qty {item.quantity}
                          </span>
                          {isHost && !isConfirming && (
                            <button
                              type="button"
                              aria-label={`Host remove ${item.name}`}
                              title={`Host: Remove ${item.addedByName}'s item`}
                              onClick={() => setConfirmRemoveId(item.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                      <span className="w-12 text-right text-xs font-bold text-slate-900">
                        ₹{item.price * item.quantity}
                      </span>
                    </div>
                  </div>

                  {isHost && !isMine && isConfirming && (
                    <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px]">
                      <span className="font-semibold text-rose-900">
                        Remove {item.addedByName.split(' ')[0]}&apos;s {item.name}?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveId(null)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmRemoveId(null);
                            onRemoveItem(item.id);
                          }}
                          className="rounded-lg bg-rose-600 px-2 py-1 font-bold text-white hover:bg-rose-700"
                        >
                          Confirm Remove
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Restaurant Menu */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Menu</h2>
          <span className="text-[11px] font-medium text-slate-500">
            Menu via {menuSource.toUpperCase()}
          </span>
        </div>

        {/* Category Pills */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loadingMenu ? (
          <p className="py-6 text-center text-xs text-slate-500">Loading menu...</p>
        ) : (
          <div className="space-y-2.5">
            {visibleMenu.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-xs border ${
                        item.isVeg
                          ? 'border-emerald-600 bg-emerald-500'
                          : 'border-rose-600 bg-rose-500'
                      }`}
                    />
                    <h3 className="truncate text-sm font-bold text-slate-900">
                      {item.name}
                    </h3>
                    {item.isPopular && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold text-[#FF5200]">
                        <Sparkles className="h-2.5 w-2.5" />
                        Popular
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                    {item.description}
                  </p>
                  <p className="mt-1.5 text-xs font-extrabold text-slate-900">
                    ₹{item.price}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onAddItem(item)}
                  className="shrink-0 rounded-xl border border-[#FF5200] bg-orange-50 px-3.5 py-2 text-xs font-extrabold text-[#FF5200] transition hover:bg-[#FF5200] hover:text-white active:scale-95"
                >
                  + Add
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sticky Bottom Checkout Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 p-3 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {totalItems} {totalItems === 1 ? 'item' : 'items'} · Delivery ₹{order.deliveryFee} split
            </p>
            <p className="text-base font-extrabold text-slate-900">₹{subtotal}</p>
          </div>
          <button
            type="button"
            disabled={totalItems === 0}
            onClick={onProceedToSplit}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5200] px-5 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#e64a00] disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {unlocked ? 'Split & Pay' : 'Review Split'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
