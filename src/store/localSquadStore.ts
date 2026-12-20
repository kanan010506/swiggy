import type {
  AddItemInput,
  CreateOrderInput,
  Hostel,
  SquadOrder,
  SquadOrderStatus,
  Student,
} from '../types/squad';
import type { SquadStore } from './SquadStore';
import { createSeedOrders, SEED_HOSTELS, SEED_STUDENTS } from './seedData';

const ORDERS_KEY = 'squadcart_orders_v1';
const STUDENTS_KEY = 'squadcart_students_v1';
const CHANNEL_NAME = 'squadcart_sync_v1';

const listeners = new Set<() => void>();
let channel: BroadcastChannel | null = null;

function ensureChannel() {
  if (typeof window === 'undefined') return null;
  if (!channel && 'BroadcastChannel' in window) {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = () => {
      notifyListeners();
    };
  }
  return channel;
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === ORDERS_KEY || e.key === STUDENTS_KEY) {
      notifyListeners();
    }
  });
}

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

function broadcastUpdate() {
  ensureChannel()?.postMessage({ type: 'SYNC', ts: Date.now() });
  notifyListeners();
}

function loadOrders(): SquadOrder[] {
  const raw = localStorage.getItem(ORDERS_KEY);
  if (!raw) {
    const seeded = createSeedOrders();
    localStorage.setItem(ORDERS_KEY, JSON.stringify(seeded));
    return seeded;
  }
  try {
    return JSON.parse(raw) as SquadOrder[];
  } catch {
    const seeded = createSeedOrders();
    localStorage.setItem(ORDERS_KEY, JSON.stringify(seeded));
    return seeded;
  }
}

function saveOrders(orders: SquadOrder[]) {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  broadcastUpdate();
}

function loadStudents(): Student[] {
  const raw = localStorage.getItem(STUDENTS_KEY);
  if (!raw) {
    localStorage.setItem(STUDENTS_KEY, JSON.stringify(SEED_STUDENTS));
    return SEED_STUDENTS;
  }
  try {
    return JSON.parse(raw) as Student[];
  } catch {
    localStorage.setItem(STUDENTS_KEY, JSON.stringify(SEED_STUDENTS));
    return SEED_STUDENTS;
  }
}

function saveStudents(students: Student[]) {
  localStorage.setItem(STUDENTS_KEY, JSON.stringify(students));
  broadcastUpdate();
}

export function getSubtotal(order: SquadOrder): number {
  return order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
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

export const localSquadStore: SquadStore = {
  getHostels(): Hostel[] {
    return SEED_HOSTELS;
  },

  getStudents(): Student[] {
    return loadStudents();
  },

  async findStudentById(studentId: string): Promise<Student | undefined> {
    return loadStudents().find((s) => s.id === studentId);
  },

  async upsertStudent(student: Student): Promise<Student> {
    const students = loadStudents();
    const idx = students.findIndex((s) => s.id === student.id);
    const updated =
      idx >= 0
        ? students.map((s) => (s.id === student.id ? student : s))
        : [...students, student];
    saveStudents(updated);
    return student;
  },

  getOrders(hostelId?: string): SquadOrder[] {
    const orders = loadOrders();
    const filtered = hostelId ? orders.filter((o) => o.hostelId === hostelId) : orders;
    return [...filtered].sort((a, b) => b.createdAt - a.createdAt);
  },

  getOrderById(orderId: string): SquadOrder | undefined {
    return loadOrders().find((o) => o.id === orderId);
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
    const orders = loadOrders();
    saveOrders([newOrder, ...orders]);
    return newOrder;
  },

  joinOrder(orderId: string, studentId: string): SquadOrder {
    const orders = loadOrders();
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) throw new Error('Order not found');
    const order = orders[idx];
    if (!order.memberIds.includes(studentId)) {
      orders[idx] = {
        ...order,
        memberIds: [...order.memberIds, studentId],
      };
      saveOrders(orders);
    }
    return orders[idx];
  },

  addItem(orderId: string, student: Student, item: AddItemInput): SquadOrder {
    const orders = loadOrders();
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) throw new Error('Order not found');

    const order = orders[idx];
    if (order.status !== 'open') {
      return order;
    }

    const prevSubtotal = getSubtotal(order);
    const memberIds = order.memberIds.includes(student.id)
      ? order.memberIds
      : [...order.memberIds, student.id];

    const existingItemIdx = order.items.findIndex(
      (ci) => ci.itemId === item.itemId && ci.addedBy === student.id,
    );

    const updatedItems = [...order.items];
    if (existingItemIdx >= 0) {
      const existing = updatedItems[existingItemIdx];
      updatedItems[existingItemIdx] = {
        ...existing,
        quantity: existing.quantity + 1,
      };
    } else {
      updatedItems.push({
        id: `ci_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        itemId: item.itemId,
        name: item.name,
        price: item.price,
        quantity: 1,
        isVeg: item.isVeg,
        addedBy: student.id,
        addedByName: student.name,
        addedAt: Date.now(),
      });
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

    orders[idx] = nextOrder;
    saveOrders(orders);
    return nextOrder;
  },

  updateItem(
    orderId: string,
    cartItemId: string,
    delta: number,
    currentStudent: Student,
  ): SquadOrder {
    const orders = loadOrders();
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) throw new Error('Order not found');

    const order = orders[idx];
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
    } else if (prevSubtotal < order.minOrderAmount && nextSubtotal >= order.minOrderAmount) {
      nextOrder.closerStudentId = currentStudent.id;
      nextOrder.closerStudentName = currentStudent.name;
    }

    orders[idx] = nextOrder;
    saveOrders(orders);
    return nextOrder;
  },

  removeItem(
    orderId: string,
    cartItemId: string,
    currentStudent: Student,
  ): SquadOrder {
    const orders = loadOrders();
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) throw new Error('Order not found');

    const order = orders[idx];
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

    orders[idx] = nextOrder;
    saveOrders(orders);
    return nextOrder;
  },

  confirmOrder(orderId: string, currentStudent: Student): SquadOrder {
    const orders = loadOrders();
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) throw new Error('Order not found');
    const order = orders[idx];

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

    // Award Closer Bonus DineCash if someone pushed it over the minimum
    if (updated.closerStudentId) {
      const students = loadStudents();
      const sIdx = students.findIndex((s) => s.id === updated.closerStudentId);
      if (sIdx >= 0) {
        students[sIdx] = {
          ...students[sIdx],
          dineCash: students[sIdx].dineCash + updated.closerBonusPoints,
        };
        saveStudents(students);
      }
    }

    orders[idx] = updated;
    saveOrders(orders);
    return updated;
  },

  advanceOrderStatus(orderId: string): SquadOrder {
    const orders = loadOrders();
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) throw new Error('Order not found');
    const order = orders[idx];
    const currentIdx = STATUS_FLOW.indexOf(order.status);
    if (currentIdx >= 0 && currentIdx < STATUS_FLOW.length - 1) {
      orders[idx] = {
        ...order,
        status: STATUS_FLOW[currentIdx + 1],
      };
      saveOrders(orders);
    }
    return orders[idx];
  },

  resetDemoData(): void {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(createSeedOrders()));
    // Preserve logged-in (non-seed) students while ensuring seed students exist
    const existing = loadStudents();
    const seedIds = new Set(SEED_STUDENTS.map((s) => s.id));
    const customStudents = existing.filter((s) => !seedIds.has(s.id));
    localStorage.setItem(
      STUDENTS_KEY,
      JSON.stringify([...SEED_STUDENTS, ...customStudents]),
    );
    broadcastUpdate();
  },

  subscribe(listener: () => void): () => void {
    ensureChannel();
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
