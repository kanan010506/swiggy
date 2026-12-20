export interface Hostel {
  id: string;
  name: string;
  shortName: string;
  dropPoint: string;
  addressId: string;
}

export interface Student {
  id: string;
  name: string;
  hostelId: string;
  room: string;
  avatarInitials: string;
  dineCash: number;
}

export interface CartItem {
  id: string;
  itemId: string;
  name: string;
  price: number;
  quantity: number;
  isVeg: boolean;
  addedByStudentId: string;
  addedByName: string;
  addedAt: number;
}

export type SquadOrderStatus =
  | 'open'
  | 'placed'
  | 'preparing'
  | 'out_for_delivery'
  | 'at_gate';

export interface SquadOrder {
  id: string;
  hostelId: string;
  dropPoint: string;
  restaurantId: string;
  restaurantName: string;
  restaurantCuisine: string;
  deliveryFee: number;
  minOrderAmount: number;
  creatorStudentId: string;
  creatorName: string;
  memberIds: string[];
  items: CartItem[];
  closerStudentId?: string;
  closerStudentName?: string;
  closerBonusPoints: number;
  status: SquadOrderStatus;
  expiresAt: number;
  createdAt: number;
  placedAt?: number;
  collectionCodes?: Record<string, string>;
}

export interface PersonSplit {
  studentId: string;
  studentName: string;
  room: string;
  itemsSubtotal: number;
  deliveryShare: number;
  totalDue: number;
  items: CartItem[];
  isCloser: boolean;
  collectionCode?: string;
}

export interface OrderSplitSummary {
  itemsSubtotal: number;
  deliveryFee: number;
  grandTotal: number;
  participantCount: number;
  perPersonDelivery: number;
  people: PersonSplit[];
}

export interface CreateOrderInput {
  hostel: Hostel;
  creator: Student;
  restaurantId: string;
  restaurantName: string;
  restaurantCuisine: string;
  deliveryFee: number;
  minOrderAmount?: number;
  expiresInMins?: number;
}

export interface AddItemInput {
  itemId: string;
  name: string;
  price: number;
  isVeg: boolean;
}
