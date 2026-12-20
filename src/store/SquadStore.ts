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
  findStudentById(studentId: string): Promise<Student | undefined>;
  upsertStudent(student: Student): Promise<Student>;
  getOrders(hostelId?: string): SquadOrder[];
  getOrderById(orderId: string): SquadOrder | undefined;
  createOrder(input: CreateOrderInput): SquadOrder;
  joinOrder(orderId: string, studentId: string): SquadOrder;
  addItem(orderId: string, student: Student, item: AddItemInput): SquadOrder;
  updateItem(
    orderId: string,
    cartItemId: string,
    delta: number,
    currentStudent: Student,
  ): SquadOrder;
  removeItem(
    orderId: string,
    cartItemId: string,
    currentStudent: Student,
  ): SquadOrder;
  confirmOrder(orderId: string, currentStudent: Student): SquadOrder;
  advanceOrderStatus(orderId: string): SquadOrder;
  resetDemoData(): void;
  subscribe(listener: () => void): () => void;
}
