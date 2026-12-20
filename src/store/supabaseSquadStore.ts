import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AddItemInput,
  CartItem,
  CreateOrderInput,
  Hostel,
  SquadOrder,
  SquadOrderStatus,
  Student,
} from '../types/squad';
import type { SquadStore } from './SquadStore';
import { getSubtotal } from './localSquadStore';
import { createSeedOrders, SEED_HOSTELS, SEED_STUDENTS } from './seedData';

interface StudentRow {
  id: string;
  name: string;
  hostel_id: string;
  room: string;
  avatar_initials: string;
  dine_cash: number;
}

interface SquadRow {
  id: string;
  hostel_id: string;
  drop_point: string;
  restaurant_id: string;
  restaurant_name: string;
  restaurant_cuisine: string;
  delivery_fee: number;
  min_order_amount: number;
  creator_student_id: string;
  creator_name: string;
  member_ids: string[];
  closer_student_id: string | null;
  closer_student_name: string | null;
  closer_bonus_points: number;
  status: SquadOrderStatus;
  expires_at: number;
  created_at: number;
  placed_at: number | null;
  collection_codes: Record<string, string> | null;
}

interface ItemRow {
  id: string;
  squad_id: string;
  item_id: string;
  name: string;
  price: number;
  quantity: number;
  is_veg: boolean;
  added_by: string;
  added_by_name: string;
  added_at: number;
}

function toStudent(row: StudentRow): Student {
  return {
    id: row.id,
    name: row.name,
    hostelId: row.hostel_id,
    room: row.room,
    avatarInitials: row.avatar_initials,
    dineCash: row.dine_cash,
  };
}

function toStudentRow(s: Student): StudentRow {
  return {
    id: s.id,
    name: s.name,
    hostel_id: s.hostelId,
    room: s.room,
    avatar_initials: s.avatarInitials,
    dine_cash: s.dineCash,
  };
}

function toCartItem(row: ItemRow): CartItem {
  return {
    id: row.id,
    itemId: row.item_id,
    name: row.name,
    price: row.price,
    quantity: row.quantity,
    isVeg: row.is_veg,
    addedBy: row.added_by,
    addedByName: row.added_by_name,
    addedAt: Number(row.added_at),
  };
}

function toItemRow(squadId: string, item: CartItem): ItemRow {
  return {
    id: item.id,
    squad_id: squadId,
    item_id: item.itemId,
    name: item.name,
    price: item.price,
    quantity: item.quantity,
    is_veg: item.isVeg,
    added_by: item.addedBy,
    added_by_name: item.addedByName,
    added_at: item.addedAt,
  };
}

function toSquadRow(order: SquadOrder): SquadRow {
  return {
    id: order.id,
    hostel_id: order.hostelId,
    drop_point: order.dropPoint,
    restaurant_id: order.restaurantId,
    restaurant_name: order.restaurantName,
    restaurant_cuisine: order.restaurantCuisine,
    delivery_fee: order.deliveryFee,
    min_order_amount: order.minOrderAmount,
    creator_student_id: order.creatorStudentId,
    creator_name: order.creatorName,
    member_ids: order.memberIds,
    closer_student_id: order.closerStudentId ?? null,
    closer_student_name: order.closerStudentName ?? null,
    closer_bonus_points: order.closerBonusPoints,
    status: order.status,
    expires_at: order.expiresAt,
    created_at: order.createdAt,
    placed_at: order.placedAt ?? null,
    collection_codes: order.collectionCodes ?? null,
  };
}

function toSquadOrder(row: SquadRow, items: CartItem[]): SquadOrder {
  return {
    id: row.id,
    hostelId: row.hostel_id,
    dropPoint: row.drop_point,
    restaurantId: row.restaurant_id,
    restaurantName: row.restaurant_name,
    restaurantCuisine: row.restaurant_cuisine,
    deliveryFee: row.delivery_fee,
    minOrderAmount: row.min_order_amount,
    creatorStudentId: row.creator_student_id,
    creatorName: row.creator_name,
    memberIds: Array.isArray(row.member_ids) ? row.member_ids : [],
    items,
    closerStudentId: row.closer_student_id ?? undefined,
    closerStudentName: row.closer_student_name ?? undefined,
    closerBonusPoints: row.closer_bonus_points,
    status: row.status,
    expiresAt: Number(row.expires_at),
    createdAt: Number(row.created_at),
    placedAt: row.placed_at ? Number(row.placed_at) : undefined,
    collectionCodes: row.collection_codes ?? undefined,
  };
}

function generateCollectionCode(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 9000;
  }
  return String(1000 + Math.abs(hash));
}

const STATUS_FLOW: SquadOrderStatus[] = [
  'open',
  'placed',
  'preparing',
  'out_for_delivery',
  'at_gate',
];

export function createSupabaseSquadStore(
  supabaseUrl: string,
  supabaseAnonKey: string,
): SquadStore {
  const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey);
  const listeners = new Set<() => void>();
  const ORDERS_KEY = 'squadcart_orders_v1';
  const STUDENTS_KEY = 'squadcart_students_v1';
  const CHANNEL_NAME = 'squadcart_sync_v1';
  const channel =
    typeof window !== 'undefined' && 'BroadcastChannel' in window
      ? new BroadcastChannel(CHANNEL_NAME)
      : null;

  function loadLocalOrders(): SquadOrder[] {
    try {
      const raw = localStorage.getItem(ORDERS_KEY);
      return raw ? (JSON.parse(raw) as SquadOrder[]) : createSeedOrders();
    } catch {
      return createSeedOrders();
    }
  }

  function loadLocalStudents(): Student[] {
    try {
      const raw = localStorage.getItem(STUDENTS_KEY);
      return raw ? (JSON.parse(raw) as Student[]) : [...SEED_STUDENTS];
    } catch {
      return [...SEED_STUDENTS];
    }
  }

  let cachedStudents: Student[] = loadLocalStudents();
  let cachedOrders: SquadOrder[] = loadLocalOrders();
  let realtimeChannel: RealtimeChannel | null = null;
  let hydratedOnce = false;
  let hydratingPromise: Promise<void> | null = null;

  function notifyListeners() {
    listeners.forEach((fn) => fn());
  }

  function persistLocalAndBroadcast() {
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(cachedOrders));
      localStorage.setItem(STUDENTS_KEY, JSON.stringify(cachedStudents));
      channel?.postMessage({ type: 'SYNC', ts: Date.now() });
    } catch {
      // ignore storage errors
    }
    notifyListeners();
  }

  if (channel) {
    channel.onmessage = () => {
      cachedOrders = loadLocalOrders();
      cachedStudents = loadLocalStudents();
      notifyListeners();
    };
  }

  async function seedDatabase(orders: SquadOrder[], students: Student[]) {
    const studentsResult = await supabase.from('students').upsert(students.map(toStudentRow));
    if (studentsResult.error) throw studentsResult.error;
    const squadsResult = await supabase.from('squads').upsert(orders.map(toSquadRow));
    if (squadsResult.error) throw squadsResult.error;
    const itemRows = orders.flatMap((o) =>
      o.items.map((item) => toItemRow(o.id, item)),
    );
    if (itemRows.length > 0) {
      const itemsResult = await supabase.from('items').upsert(itemRows);
      if (itemsResult.error) throw itemsResult.error;
    }
  }

  function mergeStudents(remoteStudents: Student[], localStudents: Student[]): Student[] {
    const studentsById = new Map(localStudents.map((student) => [student.id, student]));
    for (const student of remoteStudents) {
      studentsById.set(student.id, student);
    }
    return Array.from(studentsById.values());
  }

  async function hydrateFromSupabase() {
    if (hydratingPromise) return hydratingPromise;
    hydratingPromise = (async () => {
      try {
        const [studentsRes, squadsRes, itemsRes] = await Promise.all([
          supabase.from('students').select('*'),
          supabase.from('squads').select('*').order('created_at', { ascending: false }),
          supabase.from('items').select('*').order('added_at', { ascending: true }),
        ]);

        if (studentsRes.error || squadsRes.error || itemsRes.error) {
          console.warn(
            '[SquadCart Supabase] Fetch error:',
            studentsRes.error || squadsRes.error || itemsRes.error,
          );
          return;
        }

        const studentRows = (studentsRes.data ?? []) as StudentRow[];
        const squadRows = (squadsRes.data ?? []) as SquadRow[];
        const itemRows = (itemsRes.data ?? []) as ItemRow[];

        cachedStudents = mergeStudents(
          studentRows.map(toStudent),
          cachedStudents,
        );

        // Keep the demo feed available even if students were added before the first seed.
        if (!hydratedOnce && squadRows.length === 0) {
          const seedOrders = createSeedOrders();
          const seededStudents = mergeStudents(SEED_STUDENTS, cachedStudents);
          await seedDatabase(seedOrders, seededStudents);
          cachedStudents = seededStudents;
          cachedOrders = seedOrders;
          hydratedOnce = true;
          notifyListeners();
          return;
        }

        hydratedOnce = true;
        const itemsBySquad = new Map<string, CartItem[]>();
        for (const row of itemRows) {
          const list = itemsBySquad.get(row.squad_id) ?? [];
          list.push(toCartItem(row));
          itemsBySquad.set(row.squad_id, list);
        }

        cachedOrders = squadRows.map((row) =>
          toSquadOrder(row, itemsBySquad.get(row.id) ?? []),
        );
        notifyListeners();
      } catch (error) {
        console.warn('[SquadCart Supabase] Hydration failed:', error);
      } finally {
        hydratingPromise = null;
      }
    })();
    return hydratingPromise;
  }

  function ensureRealtime() {
    if (realtimeChannel) return;
    void hydrateFromSupabase();
    realtimeChannel = supabase
      .channel('squadcart_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'squads' },
        () => {
          void hydrateFromSupabase();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'items' },
        () => {
          void hydrateFromSupabase();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'students' },
        () => {
          void hydrateFromSupabase();
        },
      )
      .subscribe();
  }

  return {
    getHostels(): Hostel[] {
      return SEED_HOSTELS;
    },

    getStudents(): Student[] {
      return cachedStudents;
    },

    async findStudentById(studentId: string): Promise<Student | undefined> {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('id', studentId)
        .maybeSingle();
      if (error) {
        throw new Error(`Unable to look up student profile: ${error.message}`);
      }
      if (!data) return undefined;

      const student = toStudent(data as StudentRow);
      cachedStudents = mergeStudents([student], cachedStudents);
      persistLocalAndBroadcast();
      return student;
    },

    async upsertStudent(student: Student): Promise<Student> {
      const { data, error } = await supabase
        .from('students')
        .upsert(toStudentRow(student))
        .select('*')
        .single();
      if (error) {
        throw new Error(`Unable to save student profile: ${error.message}`);
      }
      const saved = toStudent(data as StudentRow);
      cachedStudents = mergeStudents([saved], cachedStudents);
      persistLocalAndBroadcast();
      return saved;
    },

    getOrders(hostelId?: string): SquadOrder[] {
      const filtered = hostelId
        ? cachedOrders.filter((o) => o.hostelId === hostelId)
        : cachedOrders;
      return [...filtered].sort((a, b) => b.createdAt - a.createdAt);
    },

    getOrderById(orderId: string): SquadOrder | undefined {
      return cachedOrders.find((o) => o.id === orderId);
    },

    createOrder(input: CreateOrderInput): SquadOrder {
      const now = Date.now();
      const newOrder: SquadOrder = {
        id: `ord_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        hostelId: input.hostel.id,
        dropPoint: input.hostel.dropPoint,
        restaurantId: input.restaurantId,
        restaurantName: input.restaurantName,
        restaurantCuisine: input.restaurantCuisine,
        deliveryFee: input.deliveryFee,
        minOrderAmount: input.minOrderAmount ?? 200,
        creatorStudentId: input.creator.id,
        creatorName: input.creator.name,
        memberIds: [input.creator.id],
        items: [],
        closerBonusPoints: 25,
        status: 'open',
        expiresAt: now + (input.expiresInMins ?? 15) * 60_000,
        createdAt: now,
      };

      cachedOrders = [newOrder, ...cachedOrders];
      persistLocalAndBroadcast();

      void supabase
        .from('squads')
        .insert(toSquadRow(newOrder))
        .then(({ error }) => {
          if (error) console.warn('[SquadCart Supabase] createOrder fallback to local:', error.message);
        });

      return newOrder;
    },

    joinOrder(orderId: string, studentId: string): SquadOrder {
      const idx = cachedOrders.findIndex((o) => o.id === orderId);
      if (idx === -1) throw new Error('Order not found');
      const order = cachedOrders[idx];
      if (!order.memberIds.includes(studentId)) {
        const updated: SquadOrder = {
          ...order,
          memberIds: [...order.memberIds, studentId],
        };
        cachedOrders = cachedOrders.map((o) => (o.id === orderId ? updated : o));
        persistLocalAndBroadcast();

        void supabase
          .from('squads')
          .update({ member_ids: updated.memberIds })
          .eq('id', orderId)
          .then(({ error }) => {
            if (error) console.warn('[SquadCart Supabase] joinOrder fallback to local:', error.message);
          });
        return updated;
      }
      return order;
    },

    addItem(orderId: string, student: Student, item: AddItemInput): SquadOrder {
      const idx = cachedOrders.findIndex((o) => o.id === orderId);
      if (idx === -1) throw new Error('Order not found');

      const order = cachedOrders[idx];
      if (order.status !== 'open') return order;

      const prevSubtotal = getSubtotal(order);
      const memberIds = order.memberIds.includes(student.id)
        ? order.memberIds
        : [...order.memberIds, student.id];

      const existingItemIdx = order.items.findIndex(
        (ci) => ci.itemId === item.itemId && ci.addedBy === student.id,
      );

      const updatedItems = [...order.items];
      let targetCartItem: CartItem;
      let isUpdate = false;

      if (existingItemIdx >= 0) {
        isUpdate = true;
        targetCartItem = {
          ...updatedItems[existingItemIdx],
          quantity: updatedItems[existingItemIdx].quantity + 1,
        };
        updatedItems[existingItemIdx] = targetCartItem;
      } else {
        targetCartItem = {
          id: `ci_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          itemId: item.itemId,
          name: item.name,
          price: item.price,
          quantity: 1,
          isVeg: item.isVeg,
          addedBy: student.id,
          addedByName: student.name,
          addedAt: Date.now(),
        };
        updatedItems.push(targetCartItem);
      }

      const nextOrder: SquadOrder = {
        ...order,
        memberIds,
        items: updatedItems,
      };

      const nextSubtotal = getSubtotal(nextOrder);
      if (prevSubtotal < order.minOrderAmount && nextSubtotal >= order.minOrderAmount) {
        nextOrder.closerStudentId = student.id;
        nextOrder.closerStudentName = student.name;
      }

      cachedOrders = cachedOrders.map((o) => (o.id === orderId ? nextOrder : o));
      persistLocalAndBroadcast();

      void (async () => {
        if (isUpdate) {
          await supabase
            .from('items')
            .update({ quantity: targetCartItem.quantity })
            .eq('id', targetCartItem.id);
        } else {
          await supabase.from('items').insert(toItemRow(orderId, targetCartItem));
        }
        await supabase
          .from('squads')
          .update({
            member_ids: nextOrder.memberIds,
            closer_student_id: nextOrder.closerStudentId ?? null,
            closer_student_name: nextOrder.closerStudentName ?? null,
          })
          .eq('id', orderId);
      })();

      return nextOrder;
    },

    updateItem(
      orderId: string,
      cartItemId: string,
      delta: number,
      currentStudent: Student,
    ): SquadOrder {
      const idx = cachedOrders.findIndex((o) => o.id === orderId);
      if (idx === -1) throw new Error('Order not found');

      const order = cachedOrders[idx];
      if (order.status !== 'open') return order;

      const targetItem = order.items.find((ci) => ci.id === cartItemId);
      if (!targetItem) throw new Error('Cart item not found');

      // Ownership check enforced in data layer
      if (targetItem.addedBy !== currentStudent.id) {
        throw new Error(
          `Permission denied: ${targetItem.addedByName} owns this item.`,
        );
      }

      const prevSubtotal = getSubtotal(order);
      const nextQty = targetItem.quantity + delta;
      const updatedItems = order.items
        .map((ci) =>
          ci.id === cartItemId ? { ...ci, quantity: ci.quantity + delta } : ci,
        )
        .filter((ci) => ci.quantity > 0);

      const nextOrder: SquadOrder = {
        ...order,
        items: updatedItems,
      };

      const nextSubtotal = getSubtotal(nextOrder);
      if (nextSubtotal < order.minOrderAmount) {
        nextOrder.closerStudentId = undefined;
        nextOrder.closerStudentName = undefined;
      } else if (
        prevSubtotal < order.minOrderAmount &&
        nextSubtotal >= order.minOrderAmount
      ) {
        nextOrder.closerStudentId = currentStudent.id;
        nextOrder.closerStudentName = currentStudent.name;
      }

      cachedOrders = cachedOrders.map((o) => (o.id === orderId ? nextOrder : o));
      persistLocalAndBroadcast();

      void (async () => {
        if (nextQty <= 0) {
          await supabase.from('items').delete().eq('id', cartItemId);
        } else {
          await supabase
            .from('items')
            .update({ quantity: nextQty })
            .eq('id', cartItemId);
        }
        await supabase
          .from('squads')
          .update({
            closer_student_id: nextOrder.closerStudentId ?? null,
            closer_student_name: nextOrder.closerStudentName ?? null,
          })
          .eq('id', orderId);
      })();

      return nextOrder;
    },

    removeItem(
      orderId: string,
      cartItemId: string,
      currentStudent: Student,
    ): SquadOrder {
      const idx = cachedOrders.findIndex((o) => o.id === orderId);
      if (idx === -1) throw new Error('Order not found');

      const order = cachedOrders[idx];
      if (order.status !== 'open') return order;

      const targetItem = order.items.find((ci) => ci.id === cartItemId);
      if (!targetItem) throw new Error('Cart item not found');

      const isOwner = targetItem.addedBy === currentStudent.id;
      const isHost = order.creatorStudentId === currentStudent.id;
      if (!isOwner && !isHost) {
        throw new Error(
          'Permission denied: only the item owner or squad host can remove this item.',
        );
      }

      const updatedItems = order.items.filter((ci) => ci.id !== cartItemId);
      const nextOrder: SquadOrder = {
        ...order,
        items: updatedItems,
      };

      if (getSubtotal(nextOrder) < order.minOrderAmount) {
        nextOrder.closerStudentId = undefined;
        nextOrder.closerStudentName = undefined;
      }

      cachedOrders = cachedOrders.map((o) => (o.id === orderId ? nextOrder : o));
      persistLocalAndBroadcast();

      void (async () => {
        await supabase.from('items').delete().eq('id', cartItemId);
        await supabase
          .from('squads')
          .update({
            closer_student_id: nextOrder.closerStudentId ?? null,
            closer_student_name: nextOrder.closerStudentName ?? null,
          })
          .eq('id', orderId);
      })();

      return nextOrder;
    },

    confirmOrder(orderId: string, currentStudent: Student): SquadOrder {
      const idx = cachedOrders.findIndex((o) => o.id === orderId);
      if (idx === -1) throw new Error('Order not found');
      const order = cachedOrders[idx];
      if (order.status !== 'open') return order;
      if (!order.memberIds.includes(currentStudent.id)) {
        throw new Error('Permission denied: join this squad before confirming it.');
      }

      const participantIds = Array.from(
        new Set(order.items.map((i) => i.addedBy)),
      );
      const codes: Record<string, string> = {};
      participantIds.forEach((sid) => {
        codes[sid] = generateCollectionCode(`${order.id}_${sid}`);
      });

      const updated: SquadOrder = {
        ...order,
        status: 'placed',
        placedAt: Date.now(),
        collectionCodes: codes,
      };

      cachedOrders = cachedOrders.map((o) => (o.id === orderId ? updated : o));

      let updatedCloser: Student | undefined;
      if (updated.closerStudentId) {
        cachedStudents = cachedStudents.map((s) => {
          if (s.id === updated.closerStudentId) {
            updatedCloser = {
              ...s,
              dineCash: s.dineCash + updated.closerBonusPoints,
            };
            return updatedCloser;
          }
          return s;
        });
      }

      persistLocalAndBroadcast();

      void (async () => {
        await supabase
          .from('squads')
          .update({
            status: updated.status,
            placed_at: updated.placedAt ?? null,
            collection_codes: updated.collectionCodes ?? null,
          })
          .eq('id', orderId);
        if (updatedCloser) {
          await supabase
            .from('students')
            .update({ dine_cash: updatedCloser.dineCash })
            .eq('id', updatedCloser.id);
        }
      })();

      return updated;
    },

    advanceOrderStatus(orderId: string): SquadOrder {
      const idx = cachedOrders.findIndex((o) => o.id === orderId);
      if (idx === -1) throw new Error('Order not found');
      const order = cachedOrders[idx];
      const currentIdx = STATUS_FLOW.indexOf(order.status);
      if (currentIdx >= 0 && currentIdx < STATUS_FLOW.length - 1) {
        const nextStatus = STATUS_FLOW[currentIdx + 1];
        const updated: SquadOrder = {
          ...order,
          status: nextStatus,
        };
        cachedOrders = cachedOrders.map((o) => (o.id === orderId ? updated : o));
        persistLocalAndBroadcast();

        void supabase
          .from('squads')
          .update({ status: nextStatus })
          .eq('id', orderId);

        return updated;
      }
      return order;
    },

    resetDemoData(): void {
      const freshOrders = createSeedOrders();
      const seedIds = new Set(SEED_STUDENTS.map((s) => s.id));
      const customStudents = cachedStudents.filter((s) => !seedIds.has(s.id));
      const preservedStudents = [...SEED_STUDENTS, ...customStudents];
      cachedOrders = freshOrders;
      cachedStudents = preservedStudents;
      persistLocalAndBroadcast();

      void (async () => {
        const itemsDelete = await supabase.from('items').delete().neq('id', '');
        if (itemsDelete.error) throw itemsDelete.error;
        const squadsDelete = await supabase.from('squads').delete().neq('id', '');
        if (squadsDelete.error) throw squadsDelete.error;
        await seedDatabase(freshOrders, preservedStudents);
      })().catch((error: unknown) => {
        console.error('[SquadCart Supabase] Demo reset failed:', error);
      });
    },

    subscribe(listener: () => void): () => void {
      ensureRealtime();
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
