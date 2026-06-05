import { create } from 'zustand';
import type {
  DashboardRealtimeData,
  HeatmapCell,
  TrafficFlowData,
  RevenueRankingItem,
  ChargerUtilizationData,
  RestroomQueueData,
} from '../../shared/types';

interface DashboardState {
  data: DashboardRealtimeData | null;
  isConnected: boolean;
  lastUpdate: number | null;
  connect: () => WebSocket | null;
  disconnect: () => void;
}

export const useDashboardStore = create<DashboardState>((set, get) => {
  let ws: WebSocket | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let reconnectAttempts = 0;
  const MAX_RECONNECT_ATTEMPTS = 10;
  const RECONNECT_DELAY = 2000;

  const clearReconnectTimer = () => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  };

  return {
    data: null,
    isConnected: false,
    lastUpdate: null,
    
    connect: () => {
      if (ws && ws.readyState === WebSocket.OPEN) return ws;
      if (ws && ws.readyState === WebSocket.CONNECTING) return ws;
      
      clearReconnectTimer();
      
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//localhost:3002/`;
      
      console.log('Connecting to WebSocket:', wsUrl);
      ws = new WebSocket(wsUrl);
      
      ws.onopen = () => {
        console.log('WebSocket connected');
        set({ isConnected: true });
        reconnectAttempts = 0;
      };
      
      ws.onmessage = (event) => {
        try {
          const data: DashboardRealtimeData = JSON.parse(event.data);
          set({ data, lastUpdate: Date.now() });
        } catch (e) {
          console.error('WebSocket parse error:', e);
        }
      };
      
      ws.onclose = () => {
        console.log('WebSocket disconnected');
        set({ isConnected: false });
        ws = null;
        
        if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
          reconnectAttempts++;
          console.log(`Reconnecting... Attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS}`);
          reconnectTimer = setTimeout(() => {
            get().connect();
          }, RECONNECT_DELAY);
        } else {
          console.error('Max reconnection attempts reached');
        }
      };
      
      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };
      
      return ws;
    },
    
    disconnect: () => {
      clearReconnectTimer();
      reconnectAttempts = 0;
      if (ws) {
        ws.close();
        ws = null;
      }
      set({ isConnected: false });
    },
  };
});
