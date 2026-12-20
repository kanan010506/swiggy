import type {
  AddItemInput,
  CreateOrderInput,
  Hostel,
  SquadOrder,
  Student,
} from '../types/squad';

/**
 * Clean persistence & real-time sync contract for SquadCart.
 * Replace `localSquadStore` with a Supabase-backed implementation
 * of this interface without changing any UI components.
 */
export interface SquadStore {
  getHostels(): Hostel[];
  getStudents(): Student[];
  getOrders(hostelId?: string): SquadOrder[];
  getOrderById(orderId: string): SquadOrder | undefined;
  createOrder(input: CreateOrderInput): SquadOrder;
  joinOrder(orderId: string, studentId: string): SquadOrder;
  addItem(orderId: string, student: Student, item: AddItemInput): SquadOrder;
  updateItemQty(
    orderId: string,
    cartItemId: string,
    delta: number,
    actor: Student,
  ): SquadOrder;
  confirmOrder(orderId: string): SquadOrder;
  advanceOrderStatus(orderId: string): SquadOrder;
  resetDemoData(): void;
  subscribe(listener: () => void): () => void;
}
