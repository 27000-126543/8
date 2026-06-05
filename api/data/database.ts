import { v4 as uuidv4 } from 'uuid';
import type {
  User, ServiceArea, ParkingZone, ParkingSpot, VehicleEntry,
  Charger, FuelPrice, Reservation, ChargeSession,
  Shop, Dish, Order, OrderItem, Restroom, Stall,
  UsageRecord, Device, InspectionTask, WorkOrder, SystemConfig
} from '../../shared/types';

class Database {
  private static instance: Database;
  
  users: User[] = [];
  serviceAreas: ServiceArea[] = [];
  parkingZones: ParkingZone[] = [];
  parkingSpots: ParkingSpot[] = [];
  vehicleEntries: VehicleEntry[] = [];
  chargers: Charger[] = [];
  fuelPrices: FuelPrice[] = [];
  reservations: Reservation[] = [];
  chargeSessions: ChargeSession[] = [];
  shops: Shop[] = [];
  dishes: Dish[] = [];
  orders: Order[] = [];
  orderItems: OrderItem[] = [];
  restrooms: Restroom[] = [];
  stalls: Stall[] = [];
  usageRecords: UsageRecord[] = [];
  devices: Device[] = [];
  inspectionTasks: InspectionTask[] = [];
  workOrders: WorkOrder[] = [];
  systemConfig: SystemConfig = {
    parkingLockDuration: 900,
    parkingLockTimeout: 15,
    freeParkingTime: 30,
    orderPickupTimeout: 30,
    recommendedItemsCount: 5,
    workOrderTimeout: 172800,
    workOrderEscalationHours: 48,
    restroomCleaningInterval: 3600,
    restroomUsageThreshold: 50,
    cleaningTriggerThreshold: 100,
    dashboardRefreshInterval: 5,
    inspectionCycleDays: 7,
  };

  private constructor() {
    this.initializeMockData();
  }

  static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }

  private initializeMockData() {
    const now = new Date().toISOString();

    this.users = [
      { id: '1', username: 'admin', name: '系统管理员', realName: '系统管理员', role: 'admin', email: 'admin@example.com', phone: '13800138000', serviceArea: '全部服务区', status: 'active', createdAt: now, updatedAt: now },
      { id: '2', username: 'manager1', name: '张经理', realName: '张经理', role: 'manager', email: 'manager1@example.com', phone: '13800138001', serviceArea: '京沪高速济南服务区', status: 'active', createdAt: now, updatedAt: now },
      { id: '3', username: 'inspector1', name: '李巡检', realName: '李巡检', role: 'inspector', email: 'inspector1@example.com', phone: '13800138002', serviceArea: '京沪高速济南服务区', status: 'active', createdAt: now, updatedAt: now },
      { id: '4', username: 'merchant1', name: '王商户', realName: '王商户', role: 'merchant', shopId: 1, storeId: 'S001', email: 'merchant1@example.com', phone: '13800138003', serviceArea: '京沪高速济南服务区', status: 'active', createdAt: now, updatedAt: now },
    ];

    this.serviceAreas = [
      { id: 1, name: '京沪高速济南服务区', location: '山东省济南市', highway: '京沪高速(G2)', direction: '双向', status: 'active', createdAt: now },
      { id: 2, name: '京台高速泰安服务区', location: '山东省泰安市', highway: '京台高速(G3)', direction: '北京方向', status: 'active', createdAt: now },
    ];

    this.parkingZones = [
      { id: 1, serviceAreaId: 1, name: 'A区-小车停车区', vehicleType: 'car', totalSpots: 100 },
      { id: 2, serviceAreaId: 1, name: 'B区-货车停车区', vehicleType: 'truck', totalSpots: 50 },
      { id: 3, serviceAreaId: 1, name: 'C区-客车停车区', vehicleType: 'bus', totalSpots: 20 },
      { id: 4, serviceAreaId: 1, name: 'D区-综合停车区', vehicleType: 'all', totalSpots: 80 },
    ];

    let spotId = 1;
    this.parkingZones.forEach(zone => {
      for (let i = 1; i <= zone.totalSpots; i++) {
        const rand = Math.random();
        let status: ParkingSpot['status'] = 'available';
        if (rand > 0.7) status = 'occupied';
        else if (rand > 0.6) status = 'locked';
        
        this.parkingSpots.push({
          id: spotId++,
          zoneId: zone.id,
          spotNumber: `${zone.name.charAt(0)}${String(i).padStart(3, '0')}`,
          status,
          occupiedBy: status === 'occupied' ? `车辆${Math.floor(Math.random() * 1000)}` : undefined,
          occupiedAt: status === 'occupied' ? new Date(Date.now() - Math.random() * 3600000).toISOString() : undefined,
        });
      }
    });

    const vehicleTypes: Array<'car' | 'truck' | 'bus'> = ['car', 'truck', 'bus'];
    const provinces = ['京', '沪', '粤', '鲁', '苏', '浙', '冀', '豫'];
    for (let i = 1; i <= 50; i++) {
      const province = provinces[Math.floor(Math.random() * provinces.length)];
      const number = Math.floor(Math.random() * 90000 + 10000);
      this.vehicleEntries.push({
        id: i,
        plateNumber: `${province}${String.fromCharCode(65 + Math.floor(Math.random() * 26))}${number}`,
        vehicleType: vehicleTypes[Math.floor(Math.random() * 3)],
        serviceAreaId: 1,
        entryTime: new Date(Date.now() - Math.random() * 7200000).toISOString(),
        recommendedZoneId: Math.floor(Math.random() * 4) + 1,
      });
    }

    for (let i = 1; i <= 20; i++) {
      const rand = Math.random();
      let status: Charger['status'] = 'available';
      if (rand > 0.6) status = 'charging';
      else if (rand > 0.5) status = 'reserved';
      else if (rand > 0.48) status = 'fault';

      this.chargers.push({
        id: i,
        serviceAreaId: 1,
        code: `DC-${String(i).padStart(3, '0')}`,
        powerType: i <= 12 ? 'fast' : 'slow',
        powerKw: i <= 12 ? 120 : 60,
        status,
        currentPower: status === 'charging' ? Math.random() * 100 + 20 : 0,
        location: `充电桩区域${i <= 10 ? 'A' : 'B'}区`,
      });
    }

    this.fuelPrices = [
      { id: 1, serviceAreaId: 1, fuelType: '92#汽油', price: 7.58, stock: 50000, updateTime: now },
      { id: 2, serviceAreaId: 1, fuelType: '95#汽油', price: 8.12, stock: 30000, updateTime: now },
      { id: 3, serviceAreaId: 1, fuelType: '98#汽油', price: 8.85, stock: 10000, updateTime: now },
      { id: 4, serviceAreaId: 1, fuelType: '0#柴油', price: 7.23, stock: 60000, updateTime: now },
      { id: 5, serviceAreaId: 1, fuelType: '-10#柴油', price: 7.68, stock: 20000, updateTime: now },
    ];

    this.shops = [
      { id: 1, serviceAreaId: 1, name: '山东饺子馆', category: '餐饮', status: 'active', managerId: 4 },
      { id: 2, serviceAreaId: 1, name: '肯德基', category: '快餐', status: 'active' },
      { id: 3, serviceAreaId: 1, name: '便利店', category: '零售', status: 'active' },
      { id: 4, serviceAreaId: 1, name: '星巴克', category: '咖啡', status: 'active' },
      { id: 5, serviceAreaId: 1, name: '土特产店', category: '特产', status: 'active' },
    ];

    const dishesData = [
      { name: '猪肉白菜饺子', category: '主食', price: 38, sales: 156, recommended: true },
      { name: '三鲜饺子', category: '主食', price: 42, sales: 132, recommended: true },
      { name: '韭菜鸡蛋饺子', category: '主食', price: 32, sales: 98, recommended: false },
      { name: '凉拌黄瓜', category: '凉菜', price: 12, sales: 87, recommended: false },
      { name: '口水鸡', category: '凉菜', price: 28, sales: 76, recommended: true },
      { name: '紫菜蛋花汤', category: '汤类', price: 8, sales: 145, recommended: false },
      { name: '酸辣汤', category: '汤类', price: 10, sales: 65, recommended: false },
      { name: '可乐', category: '饮料', price: 6, sales: 210, recommended: false },
      { name: '矿泉水', category: '饮料', price: 3, sales: 320, recommended: false },
    ];

    let dishId = 1;
    dishesData.forEach(d => {
      this.dishes.push({
        id: dishId++,
        shopId: 1,
        name: d.name,
        category: d.category,
        price: d.price,
        salesCount: d.sales,
        isRecommended: d.recommended,
        status: 'available',
        shopName: '山东饺子馆',
      });
    });

    const orderStatuses: Array<'pending' | 'preparing' | 'ready' | 'completed'> = ['pending', 'preparing', 'ready', 'completed'];
    for (let i = 1; i <= 30; i++) {
      const status = orderStatuses[Math.floor(Math.random() * 4)];
      const total = Math.floor(Math.random() * 200) + 20;
      const createdAt = new Date(Date.now() - Math.random() * 3600000).toISOString();
      
      this.orders.push({
        id: i,
        orderNo: `ORD${Date.now()}${String(i).padStart(4, '0')}`,
        shopId: Math.floor(Math.random() * 3) + 1,
        totalAmount: total,
        status,
        takeaway: Math.random() > 0.5,
        createdAt,
        readyAt: status !== 'pending' ? new Date(Date.now() - Math.random() * 1800000).toISOString() : undefined,
        pickupDeadline: status === 'ready' ? new Date(Date.now() + 1800000).toISOString() : undefined,
        pickedUpAt: status === 'completed' ? new Date().toISOString() : undefined,
        shopName: this.shops[Math.floor(Math.random() * 3)].name,
      });

      const itemCount = Math.floor(Math.random() * 4) + 1;
      for (let j = 0; j < itemCount; j++) {
        const dish = this.dishes[Math.floor(Math.random() * this.dishes.length)];
        const qty = Math.floor(Math.random() * 3) + 1;
        this.orderItems.push({
          id: this.orderItems.length + 1,
          orderId: i,
          dishId: dish.id,
          quantity: qty,
          unitPrice: dish.price,
          subtotal: dish.price * qty,
          dishName: dish.name,
        });
      }
    }

    this.restrooms = [
      { id: 1, serviceAreaId: 1, name: '东区卫生间', location: '东侧靠近餐饮区', gender: 'unisex', totalStalls: 20 },
      { id: 2, serviceAreaId: 1, name: '西区卫生间', location: '西侧靠近停车场', gender: 'unisex', totalStalls: 15 },
      { id: 3, serviceAreaId: 1, name: '南区卫生间', location: '南区靠近加油站', gender: 'unisex', totalStalls: 12 },
    ];

    this.restrooms.forEach(restroom => {
      for (let i = 1; i <= restroom.totalStalls; i++) {
        const rand = Math.random();
        let status: Stall['status'] = 'available';
        if (rand > 0.6) status = 'occupied';
        else if (rand > 0.55) status = 'cleaning';

        this.stalls.push({
          id: this.stalls.length + 1,
          restroomId: restroom.id,
          stallNumber: `S${restroom.id}-${String(i).padStart(2, '0')}`,
          status,
          occupiedSince: status === 'occupied' ? new Date(Date.now() - Math.random() * 600000).toISOString() : undefined,
        });
      }
    });

    for (let i = 1; i <= 100; i++) {
      this.usageRecords.push({
        id: i,
        restroomId: Math.floor(Math.random() * 3) + 1,
        startTime: new Date(Date.now() - Math.random() * 86400000).toISOString(),
        endTime: new Date(Date.now() - Math.random() * 86400000 + 60000).toISOString(),
      });
    }

    const deviceTypes: Array<'lighting' | 'monitoring' | 'fire' | 'other'> = ['lighting', 'monitoring', 'fire', 'other'];
    const deviceNames = {
      lighting: '照明灯具',
      monitoring: '监控摄像头',
      fire: '消防设备',
      other: '其他设备',
    };
    for (let i = 1; i <= 50; i++) {
      const type = deviceTypes[Math.floor(Math.random() * 4)];
      const rand = Math.random();
      let status: Device['status'] = 'normal';
      if (rand > 0.9) status = 'fault';
      else if (rand > 0.85) status = 'maintenance';

      this.devices.push({
        id: i,
        serviceAreaId: 1,
        qrCode: `DEV-${String(i).padStart(5, '0')}`,
        name: `${deviceNames[type]}${String(i).padStart(3, '0')}`,
        type,
        location: `区域${Math.floor(Math.random() * 5) + 1}`,
        status,
        lastCheckDate: new Date(Date.now() - Math.random() * 7 * 86400000).toISOString().split('T')[0],
      });
    }

    const taskStatuses: Array<'pending' | 'in_progress' | 'completed' | 'abnormal'> = ['pending', 'in_progress', 'completed', 'abnormal'];
    for (let i = 1; i <= 30; i++) {
      const device = this.devices[i % this.devices.length];
      const status = taskStatuses[Math.floor(Math.random() * 4)];
      const scheduledDate = new Date(Date.now() + (Math.random() - 0.5) * 7 * 86400000).toISOString().split('T')[0];

      this.inspectionTasks.push({
        id: i,
        deviceId: device.id,
        inspectorId: status !== 'pending' ? 3 : undefined,
        scheduledDate,
        scheduledTime: `${String(Math.floor(Math.random() * 8) + 8).padStart(2, '0')}:${Math.floor(Math.random() * 6) * 10 === 0 ? '00' : '30'}`,
        status,
        checkinTime: status !== 'pending' ? new Date().toISOString() : undefined,
        hasAbnormality: status === 'abnormal',
        abnormalityDescription: status === 'abnormal' ? '设备运行异常，需要维修' : undefined,
        completedAt: status === 'completed' || status === 'abnormal' ? new Date().toISOString() : undefined,
        deviceName: device.name,
        deviceType: device.type,
        location: device.location,
        inspectorName: status !== 'pending' ? '李巡检' : undefined,
      });
    }

    const workOrderTypes: Array<'cleaning' | 'repair' | 'maintenance'> = ['cleaning', 'repair', 'maintenance'];
    const workOrderSources: Array<'automatic' | 'manual' | 'inspection'> = ['automatic', 'manual', 'inspection'];
    const workOrderStatuses: Array<'pending' | 'accepted' | 'processing' | 'completed' | 'escalated' | 'closed'> = ['pending', 'accepted', 'processing', 'completed', 'escalated', 'closed'];
    const priorities: Array<'low' | 'normal' | 'high' | 'urgent'> = ['low', 'normal', 'high', 'urgent'];

    for (let i = 1; i <= 25; i++) {
      const type = workOrderTypes[Math.floor(Math.random() * 3)];
      const status = workOrderStatuses[Math.floor(Math.random() * 6)];
      const priority = priorities[Math.floor(Math.random() * 4)];
      const createdAt = new Date(Date.now() - Math.random() * 4 * 86400000).toISOString();
      const deadline = new Date(Date.now() + this.systemConfig.workOrderTimeout * 1000 - Math.random() * 4 * 86400000).toISOString();

      const titles = {
        cleaning: '卫生间保洁',
        repair: '设备维修',
        maintenance: '设备维护',
      };

      this.workOrders.push({
        id: i,
        orderNo: `WO${Date.now()}${String(i).padStart(4, '0')}`,
        type,
        source: workOrderSources[Math.floor(Math.random() * 3)],
        priority,
        title: titles[type],
        description: `${titles[type]}工单，请及时处理`,
        handlerId: status !== 'pending' ? 3 : undefined,
        managerId: status === 'escalated' ? 2 : undefined,
        status,
        createdAt,
        deadline,
        acceptedAt: status !== 'pending' ? new Date(Date.now() - Math.random() * 3600000).toISOString() : undefined,
        completedAt: status === 'completed' || status === 'closed' ? new Date().toISOString() : undefined,
        escalatedAt: status === 'escalated' ? new Date().toISOString() : undefined,
        escalateReason: status === 'escalated' ? '超时未处理，升级至区域经理' : undefined,
        handlerName: status !== 'pending' ? '李巡检' : undefined,
      });
    }
  }

  generateOrderNo(): string {
    return `ORD${Date.now()}${uuidv4().slice(0, 4).toUpperCase()}`;
  }

  generateWorkOrderNo(): string {
    return `WO${Date.now()}${uuidv4().slice(0, 4).toUpperCase()}`;
  }

  now(): string {
    return new Date().toISOString();
  }
}

export const db = Database.getInstance();
