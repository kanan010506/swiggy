export interface McpAddress {
  id: string;
  addressLine: string;
  addressCategory: string;
  landmark?: string;
}

export interface McpMenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  isVeg: boolean;
  isPopular?: boolean;
}

export interface McpRestaurant {
  id: string;
  name: string;
  cuisines: string[];
  rating: number;
  deliveryTimeMins: number;
  deliveryFee: number;
  minOrderAmount: number;
  availabilityStatus: 'OPEN' | 'CLOSED';
  distanceKm: string;
  promoTag?: string;
}

export const MOCK_ADDRESSES: {
  addresses: McpAddress[];
  resolution: { defaultAddressId: string };
} = {
  addresses: [
    {
      id: 'addr_hostel_j',
      addressLine: 'Hostel J (Jaggi) Main Gate, TIET Patiala, Punjab 147004',
      addressCategory: 'Hostel',
      landmark: 'Near J-Block Guard Room',
    },
    {
      id: 'addr_hostel_k',
      addressLine: 'Hostel K (Kasturba) Main Gate, TIET Patiala, Punjab 147004',
      addressCategory: 'Hostel',
      landmark: 'Near K-Block Entry Gate',
    },
  ],
  resolution: {
    defaultAddressId: 'addr_hostel_j',
  },
};

export const MOCK_RESTAURANTS: McpRestaurant[] = [
  {
    id: 'rest_chai_sutta',
    name: 'Chai Sutta Bar',
    cuisines: ['Beverages', 'Maggi', 'Sandwiches'],
    rating: 4.4,
    deliveryTimeMins: 22,
    deliveryFee: 24,
    minOrderAmount: 200,
    availabilityStatus: 'OPEN',
    distanceKm: '1.1 km',
    promoTag: 'Campus Favorite',
  },
  {
    id: 'rest_wrap_chik',
    name: 'Wrap Chik Rolls & Bowls',
    cuisines: ['Rolls', 'Fast Food', 'Fries'],
    rating: 4.3,
    deliveryTimeMins: 26,
    deliveryFee: 30,
    minOrderAmount: 200,
    availabilityStatus: 'OPEN',
    distanceKm: '1.6 km',
    promoTag: '20% OFF above ₹200',
  },
  {
    id: 'rest_amrit_dhaba',
    name: 'Amrit Sweets & Dhaba',
    cuisines: ['North Indian', 'Parathas', 'Lassi'],
    rating: 4.5,
    deliveryTimeMins: 28,
    deliveryFee: 20,
    minOrderAmount: 200,
    availabilityStatus: 'OPEN',
    distanceKm: '1.9 km',
    promoTag: 'Late Night Open',
  },
  {
    id: 'rest_la_pinoz',
    name: "La Pino'z Pizza",
    cuisines: ['Pizzas', 'Garlic Bread', 'Sides'],
    rating: 4.2,
    deliveryTimeMins: 32,
    deliveryFee: 32,
    minOrderAmount: 200,
    availabilityStatus: 'OPEN',
    distanceKm: '2.4 km',
  },
];

export const MOCK_MENUS: Record<string, McpMenuItem[]> = {
  rest_chai_sutta: [
    {
      id: 'csb_adarak_chai',
      name: 'Adrak Kulhad Chai',
      description: 'Hot ginger tea served in a classic earthen kulhad.',
      price: 30,
      category: 'Chai & Beverages',
      isVeg: true,
      isPopular: true,
    },
    {
      id: 'csb_elaichi_chai',
      name: 'Elaichi Masala Chai',
      description: 'Cardamom-infused campus-favorite chai.',
      price: 35,
      category: 'Chai & Beverages',
      isVeg: true,
    },
    {
      id: 'csb_cheese_maggi',
      name: 'Double Cheese Maggi',
      description: 'Loaded street-style masala Maggi with melted cheese.',
      price: 75,
      category: 'Maggi & Snacks',
      isVeg: true,
      isPopular: true,
    },
    {
      id: 'csb_bun_maska',
      name: 'Toasted Bun Maska',
      description: 'Soft sweet bun toasted with generous Amul butter.',
      price: 45,
      category: 'Maggi & Snacks',
      isVeg: true,
    },
    {
      id: 'csb_paneer_sandwich',
      name: 'Tandoori Paneer Grill Sandwich',
      description: 'Crispy grilled sandwich stuffed with spiced paneer.',
      price: 95,
      category: 'Sandwiches',
      isVeg: true,
      isPopular: true,
    },
    {
      id: 'csb_cold_coffee',
      name: 'Thick Cold Coffee',
      description: 'Chilled blended coffee topped with choco dust.',
      price: 80,
      category: 'Chai & Beverages',
      isVeg: true,
    },
  ],
  rest_wrap_chik: [
    {
      id: 'wc_paneer_roll',
      name: 'Classic Paneer Tikka Roll',
      description: 'Char-grilled paneer wrapped in flaky paratha with mint chutney.',
      price: 95,
      category: 'Rolls',
      isVeg: true,
      isPopular: true,
    },
    {
      id: 'wc_chicken_roll',
      name: 'Double Egg Chicken Roll',
      description: 'Juicy spiced chicken & double egg in a crispy lachha wrap.',
      price: 115,
      category: 'Rolls',
      isVeg: false,
      isPopular: true,
    },
    {
      id: 'wc_peri_fries',
      name: 'Peri Peri Fries',
      description: 'Crispy golden fries tossed in tangy peri-peri spice.',
      price: 70,
      category: 'Sides',
      isVeg: true,
      isPopular: true,
    },
    {
      id: 'wc_veg_momo',
      name: 'Steamed Veg Momos (6 pcs)',
      description: 'Served with fiery red chilli garlic dip.',
      price: 65,
      category: 'Sides',
      isVeg: true,
    },
    {
      id: 'wc_mint_mojito',
      name: 'Virgin Mint Mojito',
      description: 'Refreshing lime & mint cooler.',
      price: 55,
      category: 'Beverages',
      isVeg: true,
    },
  ],
  rest_amrit_dhaba: [
    {
      id: 'ad_aloo_paratha',
      name: '2 Aloo Paratha + Curd',
      description: 'Tandoori stuffed aloo parathas with butter & fresh dahi.',
      price: 90,
      category: 'Parathas',
      isVeg: true,
      isPopular: true,
    },
    {
      id: 'ad_paneer_paratha',
      name: 'Paneer Pyaz Paratha + Pickle',
      description: 'Crisp whole-wheat paratha stuffed with spiced paneer.',
      price: 85,
      category: 'Parathas',
      isVeg: true,
    },
    {
      id: 'ad_rajma_chawal',
      name: 'Punjabi Rajma Chawal Bowl',
      description: 'Homestyle slow-cooked rajma over steamed basmati rice.',
      price: 110,
      category: 'Bowls & Thalis',
      isVeg: true,
      isPopular: true,
    },
    {
      id: 'ad_sweet_lassi',
      name: 'Patiala Sweet Lassi',
      description: 'Thick malai lassi in a tall glass.',
      price: 50,
      category: 'Beverages',
      isVeg: true,
      isPopular: true,
    },
    {
      id: 'ad_gulab_jamun',
      name: 'Hot Gulab Jamun (2 pcs)',
      description: 'Soft khoya jamuns soaked in warm cardamom syrup.',
      price: 45,
      category: 'Sweets',
      isVeg: true,
    },
  ],
  rest_la_pinoz: [
    {
      id: 'lp_margherita',
      name: 'Classic Margherita (Personal 7")',
      description: '100% mozzarella cheese & tangy signature pizza sauce.',
      price: 115,
      category: 'Pizzas',
      isVeg: true,
      isPopular: true,
    },
    {
      id: 'lp_farm_villa',
      name: 'Farm Villa Pizza (Personal 7")',
      description: 'Capsicum, onion, tomato, sweet corn & mozzarella.',
      price: 135,
      category: 'Pizzas',
      isVeg: true,
    },
    {
      id: 'lp_garlic_bread',
      name: 'Stuffed Garlic Breadsticks',
      description: '4 cheesy garlic breadsticks with jalapeno dip.',
      price: 85,
      category: 'Sides',
      isVeg: true,
      isPopular: true,
    },
    {
      id: 'lp_choco_lava',
      name: 'Choco Lava Cake',
      description: 'Warm chocolate cake with molten fudge center.',
      price: 75,
      category: 'Desserts',
      isVeg: true,
    },
    {
      id: 'lp_coke_can',
      name: 'Coca-Cola Can (300ml)',
      description: 'Chilled sparkling beverage.',
      price: 40,
      category: 'Beverages',
      isVeg: true,
    },
  ],
};
