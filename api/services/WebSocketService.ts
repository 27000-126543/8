import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import type {
  DashboardRealtimeData,
  HeatmapCell,
  TrafficFlowData,
  RevenueRankingItem,
  ChargerUtilizationData,
  RestroomQueueData,
} from '../../shared/types';
import { db } from '../data/database';

let wss: WebSocketServer | null = null;
const clients = new Set<WebSocket>();

export const initWebSocket = (server: Server) => {
  wss = new WebSocketServer({ server, path: '/' });

  wss.on('connection', (ws) => {
    clients.add(ws);
    console.log('WebSocket client connected');

    ws.on('close', () => {
      clients.delete(ws);
      console.log('WebSocket client disconnected');
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });

  startDataBroadcast();
};

const generateHeatmapData = (): HeatmapCell[] => {
  const areas = [
    '停车区A', '停车区B', '餐饮区', '服务区大厅',
    '卫生间1', '卫生间2', '充电站', '加油站',
    '便利店', '特产店', '休息区', '出入口',
    '办公楼', '维修站', '洗车区', '客房区',
    '医务室', '警务站', '充电桩区', '货车区',
    '小车区', '客车区', '危险品区', '绿化区',
    '广场', '通道1', '通道2', '通道3',
    '通道4', '通道5', '通道6', '通道7',
  ];
  
  return areas.map((area, index) => {
    const value = Math.floor(Math.random() * 80) + 10;
    return {
      areaName: area,
      value,
      x: index % 8,
      y: Math.floor(index / 8),
      intensity: value,
    };
  });
};

const generateTrafficFlow = (): TrafficFlowData => {
  const hourly: Array<{ hour: string; count: number }> = [];
  let current = 0;
  
  for (let i = 0; i < 24; i++) {
    const baseHour = new Date();
    baseHour.setHours(baseHour.getHours() - 24 + i);
    const hour = String(baseHour.getHours()).padStart(2, '0');
    
    const count = Math.floor(Math.random() * 150) + 30;
    if (i === 23) current = count;
    
    hourly.push({ hour: `${hour}:00`, count });
  }
  
  return { current, hourly };
};

const generateRevenueRanking = (): RevenueRankingItem[] => {
  const shops = [
    '山东饺子馆',
    '肯德基',
    '便利店',
    '星巴克',
    '土特产店',
  ];
  
  return shops.map(storeName => ({
    storeName,
    revenue: Math.floor(Math.random() * 50000) + 5000,
    growth: Math.round((Math.random() - 0.3) * 30),
  })).sort((a, b) => b.revenue - a.revenue);
};

const generateChargerUtilization = (): ChargerUtilizationData => {
  const chargers = db.chargers;
  const total = chargers.length;
  const available = chargers.filter(c => c.status === 'available').length;
  const charging = chargers.filter(c => c.status === 'charging').length;
  const reserved = chargers.filter(c => c.status === 'reserved').length;
  const fault = chargers.filter(c => c.status === 'fault').length;

  return {
    available,
    charging,
    reserved,
    fault,
    rate: total > 0 ? Math.round(((charging + reserved) / total) * 100) : 0,
  };
};

const generateRestroomQueue = (): RestroomQueueData => {
  const restrooms = db.restrooms;
  const available = restrooms.reduce((sum, r) => sum + (r.availableStalls || 0), 0);
  const waitTime = Math.floor(Math.random() * 8);
  
  const history: Array<{ time: string; waitTime: number }> = [];
  for (let i = 11; i >= 0; i--) {
    const time = new Date(Date.now() - i * 5 * 60 * 1000);
    history.push({
      time: `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`,
      waitTime: Math.floor(Math.random() * 10),
    });
  }
  
  return { available, waitTime, history };
};

export const generateDashboardData = (): DashboardRealtimeData => {
  return {
    heatmapData: generateHeatmapData(),
    trafficFlow: generateTrafficFlow(),
    revenueRanking: generateRevenueRanking(),
    chargerUtilization: generateChargerUtilization(),
    restroomQueue: generateRestroomQueue(),
    timestamp: Date.now(),
  };
};

const broadcast = (data: unknown) => {
  const message = JSON.stringify(data);
  clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
};

let broadcastInterval: NodeJS.Timeout | null = null;

const startDataBroadcast = () => {
  if (broadcastInterval) {
    clearInterval(broadcastInterval);
  }

  broadcastInterval = setInterval(() => {
    const data = generateDashboardData();
    broadcast(data);
  }, db.systemConfig.dashboardRefreshInterval * 1000);
};

export const updateRefreshInterval = (interval: number) => {
  db.systemConfig.dashboardRefreshInterval = interval;
  startDataBroadcast();
};

export const closeWebSocket = () => {
  if (broadcastInterval) {
    clearInterval(broadcastInterval);
  }
  if (wss) {
    wss.close();
  }
};
