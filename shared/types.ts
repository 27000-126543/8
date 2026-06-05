export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  timestamp: number;
}

export type UserRole = 'admin' | 'manager' | 'inspector' | 'merchant';
export type VehicleType = 'car' | 'truck' | 'bus';
export type ParkingSpotStatus = 'available' | 'locked' | 'occupied' | 'maintenance';
export type ChargerStatus = 'available' | 'charging' | 'reserved' | 'fault' | 'maintenance';
export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'completed' | 'cancelled' | 'expired';
export type StallStatus = 'available' | 'occupied' | 'maintenance' | 'cleaning';
export type InspectionStatus = 'pending' | 'in_progress' | 'completed' | 'abnormal';
export type WorkOrderStatus = 'pending' | 'accepted' | 'processing' | 'completed' | 'escalated' | 'closed';
export type WorkOrderType = 'cleaning' | 'repair' | 'maintenance';
export type WorkOrderSource = 'automatic' | 'manual' | 'inspection';
export type Priority = 'low' | 'normal' | 'high' | 'urgent';
export type DeviceType = 'lighting' | 'monitoring' | 'fire' | 'other';
export type DeviceStatus = 'normal' | 'fault' | 'maintenance';

export interface User {
  id: string;
  username: string;
  name: string;
  realName: string;
  role: UserRole;
  shopId?: number;
  storeId?: string;
  email?: string;
  phone?: string;
  serviceArea?: string;
  serviceAreaIds?: number[];
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export interface UserInfo {
  id: number | string;
  username: string;
  name: string;
  realName: string;
  role: UserRole;
  shopId?: number;
  storeId?: string;
  email?: string;
  phone?: string;
  serviceArea?: string;
  serviceAreaIds?: number[];
}

export interface ServiceArea {
  id: number;
  name: string;
  location?: string;
  highway?: string;
  direction?: string;
  status: string;
  createdAt: string;
}

export interface ParkingZone {
  id: number;
  serviceAreaId: number;
  name: string;
  vehicleType: VehicleType | 'all';
  totalSpots: number;
  availableSpots?: number;
}

export interface ParkingSpot {
  id: number;
  zoneId: number;
  spotNumber: string;
  status: ParkingSpotStatus;
  lockedBy?: string;
  lockedAt?: string;
  lockedExpireAt?: string;
  occupiedBy?: string;
  occupiedAt?: string;
  zoneName?: string;
}

export interface VehicleEntry {
  id: number;
  plateNumber: string;
  vehicleType: VehicleType;
  serviceAreaId: number;
  entryTime: string;
  exitTime?: string;
  recommendedZoneId?: number;
  imageUrl?: string;
}

export interface Charger {
  id: number;
  serviceAreaId: number;
  code: string;
  powerType: 'fast' | 'slow';
  powerKw: number;
  status: ChargerStatus;
  currentPower: number;
  location?: string;
  currentVehicle?: string;
}

export interface ChargerStats {
  total: number;
  available: number;
  charging: number;
  reserved: number;
  fault: number;
  utilizationRate: number;
}

export interface FuelPrice {
  id: number;
  serviceAreaId: number;
  fuelType: string;
  price: number;
  stock?: number;
  updateTime: string;
}

export interface Reservation {
  id: number;
  type: 'charge' | 'fuel' | 'parking';
  resourceId: number;
  vehicleId: number;
  userId?: number;
  status: 'active' | 'completed' | 'cancelled' | 'expired';
  createdAt: string;
  expireAt: string;
}

export interface ChargeSession {
  id: number;
  chargerId: number;
  vehicleId: number;
  startTime: string;
  endTime?: string;
  startKwh: number;
  endKwh?: number;
  totalKwh?: number;
  cost?: number;
  status: 'active' | 'completed' | 'stopped';
}

export interface Shop {
  id: number;
  serviceAreaId: number;
  name: string;
  category: string;
  managerId?: number;
  status: string;
}

export interface Dish {
  id: number;
  shopId: number;
  name: string;
  category?: string;
  price: number;
  imageUrl?: string;
  description?: string;
  salesCount: number;
  isRecommended: boolean;
  status: string;
  shopName?: string;
}

export interface Order {
  id: number;
  orderNo: string;
  shopId: number;
  userId?: number;
  totalAmount: number;
  status: OrderStatus;
  takeaway: boolean;
  createdAt: string;
  readyAt?: string;
  pickupDeadline?: string;
  pickedUpAt?: string;
  cancelReason?: string;
  items?: OrderItem[];
  shopName?: string;
}

export interface OrderItem {
  id: number;
  orderId: number;
  dishId: number;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  dishName?: string;
}

export interface Restroom {
  id: number;
  serviceAreaId: number;
  name: string;
  location?: string;
  gender?: 'male' | 'female' | 'unisex';
  totalStalls: number;
  availableStalls?: number;
  queueLength?: number;
  lastCleaned?: string;
}

export interface Stall {
  id: number;
  restroomId: number;
  stallNumber: string;
  status: StallStatus;
  occupiedSince?: string;
}

export interface UsageRecord {
  id: number;
  restroomId: number;
  stallId?: number;
  startTime: string;
  endTime?: string;
}

export interface Device {
  id: number;
  serviceAreaId: number;
  qrCode: string;
  name: string;
  type: DeviceType;
  location?: string;
  installDate?: string;
  lastCheckDate?: string;
  status: DeviceStatus;
}

export interface InspectionTask {
  id: number;
  deviceId: number;
  inspectorId?: number;
  scheduledDate: string;
  scheduledTime?: string;
  status: InspectionStatus;
  checkinTime?: string;
  checkinLocation?: string;
  result?: string;
  hasAbnormality: boolean;
  abnormalityDescription?: string;
  completedAt?: string;
  deviceName?: string;
  deviceType?: DeviceType;
  location?: string;
  inspectorName?: string;
}

export interface WorkOrder {
  id: number;
  orderNo: string;
  type: WorkOrderType;
  source: WorkOrderSource;
  sourceId?: number;
  priority: Priority;
  title: string;
  description?: string;
  handlerId?: number;
  managerId?: number;
  status: WorkOrderStatus;
  createdAt: string;
  deadline?: string;
  acceptedAt?: string;
  completedAt?: string;
  escalatedAt?: string;
  escalateReason?: string;
  closeRemark?: string;
  handlerName?: string;
  remainingHours?: number;
}

export interface SystemConfig {
  parkingLockDuration: number;
  parkingLockTimeout: number;
  freeParkingTime: number;
  orderPickupTimeout: number;
  recommendedItemsCount: number;
  workOrderTimeout: number;
  workOrderEscalationHours: number;
  restroomCleaningInterval: number;
  restroomUsageThreshold: number;
  cleaningTriggerThreshold: number;
  dashboardRefreshInterval: number;
  inspectionCycleDays: number;
}

export interface HeatmapCell {
  areaName: string;
  value: number;
  x: number;
  y: number;
  intensity: number;
}

export interface TrafficFlowData {
  current: number;
  hourly: Array<{ hour: string; count: number }>;
}

export interface RevenueRankingItem {
  storeName: string;
  revenue: number;
  growth: number;
}

export interface ChargerUtilizationData {
  available: number;
  charging: number;
  reserved: number;
  fault: number;
  rate: number;
}

export interface RestroomQueueData {
  available: number;
  waitTime: number;
  history: Array<{ time: string; waitTime: number }>;
}

export interface HeatmapPoint {
  x: number;
  y: number;
  intensity: number;
  area: string;
}

export interface TrafficData {
  time: string;
  cars: number;
  trucks: number;
  buses: number;
  total: number;
}

export interface RevenueItem {
  name: string;
  category: string;
  revenue: number;
  growth: number;
}

export interface ChargerUtilData {
  available: number;
  charging: number;
  reserved: number;
  fault: number;
  utilizationRate: number;
}

export interface QueueData {
  restroom: string;
  queueLength: number;
  waitTime: number;
}

export interface DashboardRealtimeData {
  heatmapData: HeatmapCell[];
  trafficFlow: TrafficFlowData;
  revenueRanking: RevenueRankingItem[];
  chargerUtilization: ChargerUtilizationData;
  restroomQueue: RestroomQueueData;
  timestamp: number;
}

export interface OperationSummary {
  totalVehicles: number;
  totalRevenue: number;
  avgStayTime: number;
  satisfactionRate: number;
  chargerUtilization: number;
  restroomCleanliness: number;
}

export interface ChartData {
  name: string;
  data: Array<{ name: string; value: number }>;
  type: 'line' | 'bar' | 'pie';
}

export interface OperationDetail {
  date: string;
  vehicleCount: number;
  revenue: number;
  chargerUsage: number;
  restroomUsage: number;
}

export interface SalesStat {
  date: string;
  category: string;
  amount: number;
  orderCount: number;
}

export interface UsageStat {
  date: string;
  restroomId: number;
  usageCount: number;
  avgDuration: number;
}

export interface ExportFilters {
  dateRange: [string, string];
  businessType?: string;
  serviceAreaId?: number;
  dataType: string;
}

export interface MonthlyReport {
  period: string;
  summary: OperationSummary;
  charts: ChartData[];
  details: OperationDetail[];
  generatedAt: string;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
}
