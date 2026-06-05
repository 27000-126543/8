const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3002/api';

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  timestamp: number;
}

export const fetchApi = async <T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> => {
  const token = localStorage.getItem('token');
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers as Record<string, string>,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();
  return data as ApiResponse<T>;
};

export const api = {
  auth: {
    login: (username: string, password: string) =>
      fetchApi('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }),
    getCurrentUser: () => fetchApi('/auth/me'),
    getRoles: () => fetchApi('/auth/roles'),
  },
  vehicle: {
    getVehicles: () => fetchApi('/vehicles'),
    vehicleEntry: (licensePlate: string) =>
      fetchApi('/vehicles/entry', {
        method: 'POST',
        body: JSON.stringify({ licensePlate }),
      }),
    recommendParking: (id: string) => fetchApi(`/vehicles/${id}/recommend-parking`),
    getParkingZones: () => fetchApi('/vehicles/parking/zones'),
    getParkingSpots: () => fetchApi('/vehicles/parking/spots'),
    lockParkingSpot: (id: string, minutes: number = 15) =>
      fetchApi(`/vehicles/parking/spots/${id}/lock`, {
        method: 'POST',
        body: JSON.stringify({ minutes }),
      }),
    unlockParkingSpot: (id: string) =>
      fetchApi(`/vehicles/parking/spots/${id}/unlock`, {
        method: 'POST',
      }),
    confirmParkingSpot: (id: string) =>
      fetchApi(`/vehicles/parking/spots/${id}/confirm`, {
        method: 'POST',
      }),
  },
  energy: {
    getChargers: () => fetchApi('/energy/chargers'),
    getFuelPrices: () => fetchApi('/energy/fuel-prices'),
    reserve: (type: 'charging' | 'fuel', resourceId: string, vehicleId: string) =>
      fetchApi('/energy/reserve', {
        method: 'POST',
        body: JSON.stringify({ type, resourceId, vehicleId }),
      }),
    startCharging: (id: string) =>
      fetchApi(`/energy/chargers/${id}/start`, { method: 'POST' }),
    stopCharging: (id: string) =>
      fetchApi(`/energy/chargers/${id}/stop`, { method: 'POST' }),
  },
  catering: {
    getMenu: () => fetchApi('/catering/menu'),
    createOrder: (items: Array<{ itemId: string; quantity: number }>, storeId: string) =>
      fetchApi('/catering/orders', {
        method: 'POST',
        body: JSON.stringify({ items, storeId }),
      }),
    getOrders: () => fetchApi('/catering/orders'),
    pickupOrder: (id: string) =>
      fetchApi(`/catering/orders/${id}/pickup`, { method: 'POST' }),
    cancelOrder: (id: string) =>
      fetchApi(`/catering/orders/${id}/cancel`, { method: 'POST' }),
    getSalesStatistics: () => fetchApi('/catering/sales-statistics'),
  },
  restroom: {
    getStatus: () => fetchApi('/restrooms/status'),
    getStalls: (id: string) => fetchApi(`/restrooms/${id}/stalls`),
    triggerCleaning: (id: string) =>
      fetchApi(`/restrooms/${id}/cleaning`, { method: 'POST' }),
    completeCleaning: (id: string) =>
      fetchApi(`/restrooms/cleaning/${id}/complete`, { method: 'POST' }),
    getUsageStatistics: () => fetchApi('/restrooms/usage-statistics'),
  },
  inspection: {
    getTasks: () => fetchApi('/inspection/tasks'),
    checkinTask: (id: string, qrCode: string) =>
      fetchApi(`/inspection/tasks/${id}/checkin`, {
        method: 'POST',
        body: JSON.stringify({ qrCode }),
      }),
    reportAbnormality: (id: string, description: string, images?: string[]) =>
      fetchApi(`/inspection/tasks/${id}/report`, {
        method: 'POST',
        body: JSON.stringify({ description, images }),
      }),
    getWorkOrders: () => fetchApi('/inspection/work-orders'),
    processWorkOrder: (id: string, status: string, note?: string) =>
      fetchApi(`/inspection/work-orders/${id}/process`, {
        method: 'POST',
        body: JSON.stringify({ status, note }),
      }),
    escalateWorkOrder: (id: string, reason: string) =>
      fetchApi(`/inspection/work-orders/${id}/escalate`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    getDevices: () => fetchApi('/inspection/devices'),
  },
  analytics: {
    getDashboardRealtime: () => fetchApi('/analytics/dashboard-realtime'),
    getOperationData: (params?: Record<string, string>) => {
      const query = params ? `?${new URLSearchParams(params)}` : '';
      return fetchApi(`/analytics/operation${query}`);
    },
    generateMonthlyReport: (month: string) =>
      fetchApi('/analytics/monthly-report', {
        method: 'POST',
        body: JSON.stringify({ month }),
      }),
    exportData: (format: 'xlsx' | 'pdf', params: Record<string, any>) =>
      fetchApi('/analytics/export', {
        method: 'POST',
        body: JSON.stringify({ format, ...params }),
      }),
  },
  permissions: {
    getUsers: () => fetchApi('/permissions/users'),
    createUser: (userData: any) =>
      fetchApi('/permissions/users', {
        method: 'POST',
        body: JSON.stringify(userData),
      }),
    updateUser: (id: string, userData: any) =>
      fetchApi(`/permissions/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(userData),
      }),
    getConfig: () => fetchApi('/permissions/config'),
    updateConfig: (config: any) =>
      fetchApi('/permissions/config', {
        method: 'PUT',
        body: JSON.stringify(config),
      }),
  },
};
