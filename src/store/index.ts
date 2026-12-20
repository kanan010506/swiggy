import type { OrderSplitSummary, PersonSplit, SquadOrder, Student } from '../types/squad';
import { localSquadStore } from './localSquadStore';
import { createSupabaseSquadStore } from './supabaseSquadStore';
import type { SquadStore } from './SquadStore';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const squadStore: SquadStore =
  supabaseUrl && supabaseAnonKey
    ? createSupabaseSquadStore(supabaseUrl, supabaseAnonKey)
    : localSquadStore;

export type { SquadStore };

export function computeOrderSplit(
  order: SquadOrder,
  students: Student[],
): OrderSplitSummary {
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const itemsByStudent = new Map<string, typeof order.items>();

  for (const item of order.items) {
    const list = itemsByStudent.get(item.addedBy) ?? [];
    list.push(item);
    itemsByStudent.set(item.addedBy, list);
  }

  const participantIds = Array.from(itemsByStudent.keys());
  const participantCount = participantIds.length;

  // Equal delivery fee split among participants who have items in the cart
  const baseDeliveryShare =
    participantCount > 0 ? Math.floor(order.deliveryFee / participantCount) : 0;
  const remainder =
    participantCount > 0 ? order.deliveryFee % participantCount : 0;

  const people: PersonSplit[] = participantIds.map((studentId, index) => {
    const items = itemsByStudent.get(studentId) ?? [];
    const itemsSubtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const deliveryShare = baseDeliveryShare + (index < remainder ? 1 : 0);
    const stu = studentMap.get(studentId);
    return {
      studentId,
      studentName: stu?.name ?? items[0]?.addedByName ?? 'Student',
      room: stu?.room ?? 'TIET',
      itemsSubtotal,
      deliveryShare,
      totalDue: itemsSubtotal + deliveryShare,
      items,
      isCloser: order.closerStudentId === studentId,
      collectionCode: order.collectionCodes?.[studentId],
    };
  });

  const itemsSubtotal = people.reduce((sum, p) => sum + p.itemsSubtotal, 0);

  return {
    itemsSubtotal,
    deliveryFee: participantCount > 0 ? order.deliveryFee : 0,
    grandTotal: itemsSubtotal + (participantCount > 0 ? order.deliveryFee : 0),
    participantCount,
    perPersonDelivery: participantCount > 0 ? Math.round(order.deliveryFee / participantCount) : order.deliveryFee,
    people,
  };
}
