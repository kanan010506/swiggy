import { useEffect, useState } from 'react';
import {
  disconnectMcp,
  getMcpStatus,
  startSwiggyOAuth,
  type McpStatus,
  type RestaurantDto,
} from './api/mcpClient';
import { ConfirmationTrackingScreen } from './components/ConfirmationTrackingScreen';
import { HostelFeedScreen } from './components/HostelFeedScreen';
import { SharedCartScreen } from './components/SharedCartScreen';
import { SplitPayScreen } from './components/SplitPayScreen';
import { TopBar } from './components/TopBar';
import { squadStore } from './store';
import type { Hostel, SquadOrder, Student } from './types/squad';

type Screen = 'feed' | 'cart' | 'split' | 'tracking';

export function App() {
  const [hostels] = useState<Hostel[]>(() => squadStore.getHostels());
  const [students, setStudents] = useState<Student[]>(() => squadStore.getStudents());
  const [currentStudentId, setCurrentStudentId] = useState<string>(
    () => squadStore.getStudents()[0]?.id ?? 'stu_aarav',
  );
  const [activeHostelId, setActiveHostelId] = useState<string>(
    () => squadStore.getStudents()[0]?.hostelId ?? 'hostel_j',
  );
  const [orders, setOrders] = useState<SquadOrder[]>(() =>
    squadStore.getOrders(activeHostelId),
  );
  const [screen, setScreen] = useState<Screen>('feed');
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [mcpStatus, setMcpStatus] = useState<McpStatus>({
    connected: false,
    mode: 'mock',
    reason: 'Checking Swiggy MCP...',
  });
  const [connectingSwiggy, setConnectingSwiggy] = useState(false);
  const [mcpError, setMcpError] = useState<string | null>(null);

  // Subscribe to BroadcastChannel + localStorage updates across tabs
  useEffect(() => {
    const refresh = () => {
      setStudents(squadStore.getStudents());
      setOrders(squadStore.getOrders(activeHostelId));
    };
    refresh();
    return squadStore.subscribe(refresh);
  }, [activeHostelId]);

  // Handle OAuth callback params & fetch Swiggy MCP status on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errParam = params.get('mcp_error');
    const connectedParam = params.get('mcp_connected');
    if (errParam) {
      setMcpError(errParam);
    }
    if (errParam || connectedParam) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    void getMcpStatus().then(setMcpStatus);
  }, []);

  const handleConnectSwiggy = async () => {
    setMcpError(null);
    setConnectingSwiggy(true);
    const result = await startSwiggyOAuth();
    if (result.ok) {
      window.location.href = result.authorizeUrl;
      return;
    }
    setConnectingSwiggy(false);
    setMcpError(result.error);
  };

  const handleDisconnectSwiggy = async () => {
    const next = await disconnectMcp();
    setMcpStatus(next);
  };

  const currentStudent =
    students.find((s) => s.id === currentStudentId) ?? students[0];
  const activeHostel =
    hostels.find((h) => h.id === activeHostelId) ?? hostels[0];
  const activeOrder = activeOrderId
    ? squadStore.getOrderById(activeOrderId)
    : undefined;

  const handleSelectStudent = (studentId: string) => {
    setCurrentStudentId(studentId);
    const stu = students.find((s) => s.id === studentId);
    if (stu) {
      setActiveHostelId(stu.hostelId);
      setScreen('feed');
      setActiveOrderId(null);
    }
  };

  const handleSelectHostel = (hostelId: string) => {
    setActiveHostelId(hostelId);
    setScreen('feed');
    setActiveOrderId(null);
  };

  const handleOpenOrder = (orderId: string) => {
    const order = squadStore.getOrderById(orderId);
    if (!order) return;
    setActiveOrderId(orderId);
    if (order.status === 'open') {
      squadStore.joinOrder(orderId, currentStudent.id);
      setScreen('cart');
    } else {
      setScreen('tracking');
    }
  };

  const handleCreateOrder = (restaurant: RestaurantDto) => {
    const created = squadStore.createOrder({
      hostel: activeHostel,
      creator: currentStudent,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      restaurantCuisine: restaurant.cuisines.join(', '),
      deliveryFee: restaurant.deliveryFee,
      minOrderAmount: restaurant.minOrderAmount,
    });
    setActiveOrderId(created.id);
    setScreen('cart');
  };

  const handleResetDemo = () => {
    squadStore.resetDemoData();
    setScreen('feed');
    setActiveOrderId(null);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <TopBar
        students={students}
        currentStudent={currentStudent}
        onSelectStudent={handleSelectStudent}
        hostels={hostels}
        activeHostel={activeHostel}
        onSelectHostel={handleSelectHostel}
        mcpStatus={mcpStatus}
        connectingSwiggy={connectingSwiggy}
        mcpError={mcpError}
        onDismissMcpError={() => setMcpError(null)}
        onConnectSwiggy={() => void handleConnectSwiggy()}
        onDisconnectSwiggy={() => void handleDisconnectSwiggy()}
        onResetDemo={handleResetDemo}
      />

      <main className="mx-auto max-w-md px-4 pt-4">
        {screen === 'feed' && (
          <HostelFeedScreen
            hostel={activeHostel}
            currentStudent={currentStudent}
            students={students}
            orders={orders}
            onOpenOrder={handleOpenOrder}
            onCreateOrder={handleCreateOrder}
          />
        )}

        {screen === 'cart' && activeOrder && (
          <SharedCartScreen
            order={activeOrder}
            currentStudent={currentStudent}
            onBack={() => {
              setScreen('feed');
              setActiveOrderId(null);
            }}
            onAddItem={(item) =>
              squadStore.addItem(activeOrder.id, currentStudent, {
                itemId: item.id,
                name: item.name,
                price: item.price,
                isVeg: item.isVeg,
              })
            }
            onUpdateQty={(cartItemId, delta) =>
              squadStore.updateItem(
                activeOrder.id,
                cartItemId,
                delta,
                currentStudent,
              )
            }
            onRemoveItem={(cartItemId) =>
              squadStore.removeItem(
                activeOrder.id,
                cartItemId,
                currentStudent,
              )
            }
            onProceedToSplit={() => setScreen('split')}
          />
        )}

        {screen === 'split' && activeOrder && (
          <SplitPayScreen
            order={activeOrder}
            students={students}
            currentStudent={currentStudent}
            onBack={() => setScreen('cart')}
            onConfirmOrder={() => {
              squadStore.confirmOrder(activeOrder.id);
              setScreen('tracking');
            }}
          />
        )}

        {screen === 'tracking' && activeOrder && (
          <ConfirmationTrackingScreen
            order={activeOrder}
            students={students}
            currentStudent={currentStudent}
            onAdvanceStatus={() => squadStore.advanceOrderStatus(activeOrder.id)}
            onBackToFeed={() => {
              setScreen('feed');
              setActiveOrderId(null);
            }}
          />
        )}
      </main>
    </div>
  );
}

export default App;
