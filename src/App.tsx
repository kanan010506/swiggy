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
import { LoginScreen } from './components/LoginScreen';
import { SharedCartScreen } from './components/SharedCartScreen';
import { SplitPayScreen } from './components/SplitPayScreen';
import { TopBar } from './components/TopBar';
import { squadStore } from './store';
import type { Hostel, SquadOrder, Student } from './types/squad';

type Screen = 'feed' | 'cart' | 'split' | 'tracking';

const SESSION_KEY = 'squadcart_session_v1';

function readSessionStudentId(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { studentId?: string };
    return typeof parsed.studentId === 'string' ? parsed.studentId : null;
  } catch {
    return null;
  }
}

export function App() {
  const [hostels] = useState<Hostel[]>(() => squadStore.getHostels());
  const [students, setStudents] = useState<Student[]>(() => squadStore.getStudents());
  const [currentStudentId, setCurrentStudentId] = useState<string | null>(() =>
    readSessionStudentId(),
  );
  const [restoringSession, setRestoringSession] = useState<boolean>(() =>
    Boolean(readSessionStudentId()),
  );
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [orders, setOrders] = useState<SquadOrder[]>(() => squadStore.getOrders());
  const [screen, setScreen] = useState<Screen>('feed');
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [mcpStatus, setMcpStatus] = useState<McpStatus>({
    connected: false,
    mode: 'mock',
    reason: 'Checking Swiggy MCP...',
  });
  const [connectingSwiggy, setConnectingSwiggy] = useState(false);
  const [mcpError, setMcpError] = useState<string | null>(null);

  const currentStudent = currentStudentId
    ? students.find((s) => s.id === currentStudentId)
    : undefined;
  const activeHostel =
    hostels.find((h) => h.id === currentStudent?.hostelId) ?? hostels[0];
  const hostelOrders = currentStudent
    ? orders.filter((o) => o.hostelId === activeHostel.id)
    : [];

  // Subscribe to store updates (Supabase Realtime + BroadcastChannel)
  useEffect(() => {
    const refresh = () => {
      setStudents(squadStore.getStudents());
      setOrders(squadStore.getOrders());
    };
    refresh();
    return squadStore.subscribe(refresh);
  }, []);

  // Verify persisted session against store (important for Supabase on fresh load)
  useEffect(() => {
    const savedId = readSessionStudentId();
    if (!savedId) {
      setRestoringSession(false);
      return;
    }
    let cancelled = false;
    void squadStore
      .findStudentById(savedId)
      .then((found) => {
        if (cancelled) return;
        if (found) {
          setStudents(squadStore.getStudents());
          setCurrentStudentId(found.id);
        } else {
          localStorage.removeItem(SESSION_KEY);
          setCurrentStudentId(null);
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message =
          error instanceof Error ? error.message : 'Unable to restore your session.';
        setSessionError(message);
      })
      .finally(() => {
        if (!cancelled) setRestoringSession(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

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

  const handleLogin = (student: Student) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ studentId: student.id }));
    setSessionError(null);
    setStudents(squadStore.getStudents());
    setCurrentStudentId(student.id);
    setScreen('feed');
    setActiveOrderId(null);
  };

  const handleLogout = () => {
    localStorage.removeItem(SESSION_KEY);
    setCurrentStudentId(null);
    setScreen('feed');
    setActiveOrderId(null);
  };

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

  if (restoringSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-xs font-semibold text-slate-500">
        Restoring SquadCart session...
      </div>
    );
  }

  if (!currentStudent) {
    return (
      <LoginScreen
        hostels={hostels}
        onLogin={handleLogin}
        initialError={sessionError}
      />
    );
  }

  const activeOrder = activeOrderId
    ? squadStore.getOrderById(activeOrderId)
    : undefined;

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
        currentStudent={currentStudent}
        activeHostel={activeHostel}
        mcpStatus={mcpStatus}
        connectingSwiggy={connectingSwiggy}
        mcpError={mcpError}
        onDismissMcpError={() => setMcpError(null)}
        onConnectSwiggy={() => void handleConnectSwiggy()}
        onDisconnectSwiggy={() => void handleDisconnectSwiggy()}
        onResetDemo={handleResetDemo}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-md px-4 pt-4">
        {screen === 'feed' && (
          <HostelFeedScreen
            hostel={activeHostel}
            currentStudent={currentStudent}
            students={students}
            orders={hostelOrders}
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
              squadStore.confirmOrder(activeOrder.id, currentStudent);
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
