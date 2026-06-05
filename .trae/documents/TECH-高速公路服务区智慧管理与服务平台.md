## 1. 架构设计

```mermaid
flowchart TD
    subgraph "前端层"
        A["React 18 + TypeScript"]
        B["TailwindCSS 3 样式系统"]
        C["Zustand 状态管理"]
        D["React Router 路由"]
        E["Recharts 数据可视化"]
        F["Lucide React 图标"]
    end
    
    subgraph "后端层"
        G["Express 4 API服务"]
        H["WebSocket 实时推送"]
        I["JWT 权限认证"]
        J["定时任务调度"]
    end
    
    subgraph "数据层"
        K["SQLite 关系数据库"]
        L["内存缓存层"]
        M["Mock 数据生成器"]
    end
    
    A --> G
    B --> A
    C --> A
    D --> A
    E --> A
    F --> A
    G --> H
    G --> I
    G --> J
    G --> K
    G --> L
    K --> M
```

## 2. 技术描述

- **前端**: React@18 + TypeScript + Vite@5 + TailwindCSS@3 + Zustand@4 + React Router@6 + Recharts@2 + Lucide React@0.344
- **初始化工具**: vite-init
- **后端**: Express@4 + TypeScript + WebSocket + node-cron
- **数据库**: SQLite (通过 better-sqlite3 访问)
- **实时通信**: WebSocket 实现5秒数据刷新
- **认证**: JWT Token + 四级角色权限控制
- **数据导出**: xlsx (Excel) + jspdf (PDF)

## 3. 路由定义

| 路由路径 | 页面名称 | 访问权限 | 功能描述 |
|----------|----------|----------|----------|
| / | 登录页 | 公开 | 用户登录、角色选择 |
| /dashboard | 首页大屏 | 所有登录用户 | 实时监控数据、热力图、车流密度 |
| /vehicle | 车辆管理 | 管理员/区域经理 | 车辆识别记录、停车引导管理 |
| /parking | 停车管理 | 管理员/区域经理 | 车位状态、锁定管理、超时释放 |
| /energy | 能源服务 | 所有登录用户 | 充电桩状态、油品价格、预约服务 |
| /catering | 餐饮服务 | 管理员/区域经理/商户 | 在线点餐、订单管理、菜品推荐 |
| /restroom | 卫生间管理 | 管理员/区域经理/巡查员 | 空位显示、保洁工单、使用统计 |
| /inspection | 设备巡检 | 管理员/区域经理/巡查员 | 巡检任务、工单管理、异常处理 |
| /analytics | 数据分析 | 管理员/区域经理 | 多维度报表、数据筛选、报告导出 |
| /permissions | 权限管理 | 管理员 | 用户管理、角色配置、规则设置 |
| /profile | 个人中心 | 所有登录用户 | 个人资料、密码修改、消息通知 |

## 4. API 定义

### 4.1 通用响应结构
```typescript
interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
  timestamp: number;
}
```

### 4.2 认证接口
```typescript
// 登录
POST /api/auth/login
Request: { username: string; password: string }
Response: { token: string; user: UserInfo }

// 获取当前用户信息
GET /api/auth/me
Response: { user: UserInfo; permissions: string[] }
```

### 4.3 车辆管理接口
```typescript
// 获取车辆识别记录列表
GET /api/vehicles
Query: { page?: number; pageSize?: number; plateNumber?: string; vehicleType?: string }
Response: { list: Vehicle[]; total: number }

// 车辆入场识别
POST /api/vehicles/entry
Request: { plateNumber: string; vehicleType: 'car' | 'truck' | 'bus'; imageUrl?: string }
Response: { vehicle: Vehicle; recommendedZone: ParkingZone }

// 获取推荐停车区
GET /api/vehicles/:id/recommend-parking
Response: { zones: ParkingZone[]; bestZone: ParkingZone }
```

### 4.4 停车管理接口
```typescript
// 获取所有停车位状态
GET /api/parking/spots
Query: { zone?: string; status?: string }
Response: { spots: ParkingSpot[]; zones: ParkingZone[] }

// 锁定车位
POST /api/parking/spots/:id/lock
Request: { vehicleId: string; duration?: number }
Response: { spot: ParkingSpot; expireAt: number }

// 解锁车位
POST /api/parking/spots/:id/unlock
Request: { vehicleId: string }
Response: { spot: ParkingSpot }

// 车辆到位确认
POST /api/parking/spots/:id/confirm
Request: { vehicleId: string }
Response: { spot: ParkingSpot; startTime: number }
```

### 4.5 能源服务接口
```typescript
// 获取充电桩列表
GET /api/energy/chargers
Query: { status?: string; power?: string }
Response: { chargers: Charger[]; statistics: ChargerStats }

// 获取油品价格
GET /api/energy/fuel-prices
Response: { prices: FuelPrice[]; updateTime: number }

// 预约充电/加油
POST /api/energy/reserve
Request: { type: 'charge' | 'fuel'; resourceId: string; vehicleId: string; duration?: number }
Response: { reservation: Reservation; expireAt: number }

// 开始充电
POST /api/energy/chargers/:id/start
Request: { vehicleId: string }
Response: { session: ChargeSession }

// 结束充电
POST /api/energy/chargers/:id/stop
Request: { sessionId: string }
Response: { session: ChargeSession; cost: number }
```

### 4.6 餐饮服务接口
```typescript
// 获取菜单（含推荐）
GET /api/catering/menu
Query: { category?: string; shopId?: string }
Response: { dishes: Dish[]; recommendations: Dish[] }

// 下单
POST /api/catering/orders
Request: { items: OrderItem[]; shopId: string; takeaway?: boolean }
Response: { order: Order; prepareTime: number }

// 获取订单列表
GET /api/catering/orders
Query: { status?: string; shopId?: string; page?: number }
Response: { list: Order[]; total: number }

// 确认取餐
POST /api/catering/orders/:id/pickup
Response: { order: Order }

// 取消订单（超时自动）
POST /api/catering/orders/:id/cancel
Request: { reason?: string }
Response: { order: Order }

// 获取菜品销量统计
GET /api/catering/sales-statistics
Query: { dateRange?: string; shopId?: string }
Response: { statistics: SalesStat[]; topDishes: Dish[] }
```

### 4.7 卫生间管理接口
```typescript
// 获取卫生间状态
GET /api/restrooms/status
Query: { restroomId?: string }
Response: { restrooms: Restroom[]; queueStatus: QueueStatus[] }

// 获取空位信息
GET /api/restrooms/:id/stalls
Response: { stalls: Stall[]; availableCount: number }

// 触发保洁工单
POST /api/restrooms/:id/cleaning
Request: { triggerType: 'automatic' | 'manual'; reason?: string }
Response: { workOrder: WorkOrder }

// 完成保洁
POST /api/restrooms/cleaning/:id/complete
Request: { cleanerId: string; remark?: string }
Response: { workOrder: WorkOrder }

// 获取使用统计
GET /api/restrooms/usage-statistics
Query: { dateRange?: string }
Response: { statistics: UsageStat[] }
```

### 4.8 设备巡检接口
```typescript
// 获取巡检任务列表
GET /api/inspection/tasks
Query: { status?: string; inspectorId?: string; date?: string }
Response: { list: InspectionTask[]; total: number }

// 扫码签到
POST /api/inspection/tasks/:id/checkin
Request: { inspectorId: string; deviceCode: string; location?: string }
Response: { task: InspectionTask }

// 上报异常
POST /api/inspection/tasks/:id/report
Request: { inspectorId: string; description: string; images?: string[]; severity: 'low' | 'medium' | 'high' }
Response: { task: InspectionTask; workOrder: WorkOrder }

// 获取维修工单列表
GET /api/inspection/work-orders
Query: { status?: string; priority?: string; page?: number }
Response: { list: WorkOrder[]; total: number }

// 处理工单
POST /api/inspection/work-orders/:id/process
Request: { handlerId: string; action: 'accept' | 'complete' | 'escalate'; remark?: string }
Response: { workOrder: WorkOrder }

// 升级工单（超时自动）
POST /api/inspection/work-orders/:id/escalate
Request: { reason?: string }
Response: { workOrder: WorkOrder; notifiedManagerId: string }
```

### 4.9 数据分析接口
```typescript
// 获取首页实时数据
GET /api/analytics/dashboard-realtime
Response: {
  heatmapData: HeatmapPoint[];
  trafficFlow: TrafficData[];
  revenueRanking: RevenueItem[];
  chargerUtilization: ChargerUtilData;
  restroomQueue: QueueData[];
  timestamp: number;
}

// 获取运营数据
GET /api/analytics/operation
Query: { dateRange: string; businessType?: string; serviceAreaId?: string }
Response: {
  summary: OperationSummary;
  charts: ChartData[];
  details: OperationDetail[];
}

// 生成月度报告
POST /api/analytics/monthly-report
Request: { year: number; month: number; serviceAreaId?: string }
Response: { report: MonthlyReport; downloadUrl: string }

// 导出数据
POST /api/analytics/export
Request: { type: 'excel' | 'pdf'; filters: ExportFilters; template?: string }
Response: { downloadUrl: string; filename: string }
```

### 4.10 权限管理接口
```typescript
// 获取用户列表
GET /api/permissions/users
Query: { role?: string; serviceAreaId?: string; page?: number }
Response: { list: User[]; total: number }

// 创建用户
POST /api/permissions/users
Request: { username: string; password: string; name: string; role: string; serviceAreaIds?: string[]; shopId?: string }
Response: { user: User }

// 更新用户
PUT /api/permissions/users/:id
Request: { name?: string; role?: string; serviceAreaIds?: string[]; status?: string }
Response: { user: User }

// 获取角色列表
GET /api/permissions/roles
Response: { roles: Role[] }

// 获取系统配置
GET /api/permissions/config
Response: { config: SystemConfig }

// 更新系统配置
PUT /api/permissions/config
Request: { config: Partial<SystemConfig> }
Response: { config: SystemConfig }
```

## 5. 服务器架构图

```mermaid
flowchart TD
    subgraph "客户端"
        A["Web浏览器"]
        B["移动设备"]
    end
    
    subgraph "API网关层"
        C["Express HTTP服务器"]
        D["WebSocket服务器"]
    end
    
    subgraph "中间件层"
        E["JWT认证中间件"]
        F["权限校验中间件"]
        G["请求日志中间件"]
    end
    
    subgraph "控制层"
        H["AuthController"]
        I["VehicleController"]
        J["ParkingController"]
        K["EnergyController"]
        L["CateringController"]
        M["RestroomController"]
        N["InspectionController"]
        O["AnalyticsController"]
        P["PermissionController"]
    end
    
    subgraph "服务层"
        Q["AuthService"]
        R["VehicleService"]
        S["ParkingService"]
        T["EnergyService"]
        U["CateringService"]
        V["RestroomService"]
        W["InspectionService"]
        X["AnalyticsService"]
        Y["PermissionService"]
        Z["WebSocketService"]
        AA["ScheduleService"]
    end
    
    subgraph "数据访问层"
        AB["VehicleRepository"]
        AC["ParkingRepository"]
        AD["EnergyRepository"]
        AE["CateringRepository"]
        AF["RestroomRepository"]
        AG["InspectionRepository"]
        AH["AnalyticsRepository"]
        AI["UserRepository"]
    end
    
    subgraph "数据层"
        AJ["SQLite数据库"]
        AK["内存缓存"]
    end
    
    subgraph "定时任务"
        AL["车位超时检测"]
        AM["订单超时检测"]
        AN["工单超时升级"]
        AO["保洁工单触发"]
    end
    
    A --> C
    B --> C
    A --> D
    B --> D
    C --> E
    D --> E
    E --> F
    F --> G
    G --> H
    G --> I
    G --> J
    G --> K
    G --> L
    G --> M
    G --> N
    G --> O
    G --> P
    H --> Q
    I --> R
    J --> S
    K --> T
    L --> U
    M --> V
    N --> W
    O --> X
    P --> Y
    Q --> AI
    R --> AB
    S --> AC
    T --> AD
    U --> AE
    V --> AF
    W --> AG
    X --> AH
    AB --> AJ
    AC --> AJ
    AD --> AJ
    AE --> AJ
    AF --> AJ
    AG --> AJ
    AH --> AJ
    AI --> AJ
    Z --> AK
    AA --> AL
    AA --> AM
    AA --> AN
    AA --> AO
    AL --> S
    AM --> U
    AN --> W
    AO --> V
    D --> Z
```

## 6. 数据模型

### 6.1 ER图

```mermaid
erDiagram
    USER ||--o{ VEHICLE_ENTRY : "识别记录"
    USER ||--o{ INSPECTION_TASK : "执行"
    USER ||--o{ WORK_ORDER : "处理"
    USER ||--o{ ORDER : "下单"
    USER }o--|| ROLE : "拥有"
    USER }o--o{ SERVICE_AREA : "管辖"
    USER }o--|| SHOP : "所属"
    
    VEHICLE_ENTRY ||--o{ PARKING_LOCK : "锁定"
    VEHICLE_ENTRY ||--o{ RESERVATION : "预约"
    VEHICLE_ENTRY ||--o{ CHARGE_SESSION : "充电"
    
    PARKING_ZONE ||--o{ PARKING_SPOT : "包含"
    PARKING_SPOT ||--o{ PARKING_LOCK : "被锁定"
    
    CHARGER ||--o{ RESERVATION : "被预约"
    CHARGER ||--o{ CHARGE_SESSION : "充电记录"
    
    FUEL_PRICE ||--o{ RESERVATION : "加油预约"
    
    DISH ||--o{ ORDER_ITEM : "包含"
    DISH }o--|| SHOP : "所属"
    SHOP ||--o{ ORDER : "产生"
    ORDER ||--|{ ORDER_ITEM : "包含"
    
    RESTROOM ||--o{ STALL : "包含"
    RESTROOM ||--o{ USAGE_RECORD : "使用记录"
    RESTROOM ||--o{ WORK_ORDER : "保洁工单"
    
    DEVICE ||--o{ INSPECTION_TASK : "巡检"
    DEVICE ||--o{ WORK_ORDER : "维修工单"
    INSPECTION_TASK ||--o{ WORK_ORDER : "生成"
    
    ROLE ||--o{ PERMISSION : "包含"
    
    SERVICE_AREA ||--o{ PARKING_ZONE : "包含"
    SERVICE_AREA ||--o{ CHARGER : "包含"
    SERVICE_AREA ||--o{ RESTROOM : "包含"
    SERVICE_AREA ||--o{ SHOP : "包含"
    SERVICE_AREA ||--o{ DEVICE : "包含"
    
    SYSTEM_CONFIG {
        uuid id PK
        string key
        text value
        string description
        datetime created_at
        datetime updated_at
    }
```

### 6.2 数据定义语言 (DDL)

```sql
-- 用户表
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'manager', 'inspector', 'merchant')),
  shop_id INTEGER,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (shop_id) REFERENCES shops(id)
);

-- 服务区表
CREATE TABLE service_areas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name VARCHAR(100) NOT NULL,
  location VARCHAR(255),
  highway VARCHAR(100),
  direction VARCHAR(20),
  status VARCHAR(20) DEFAULT 'active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 用户服务区关联表
CREATE TABLE user_service_areas (
  user_id INTEGER,
  service_area_id INTEGER,
  PRIMARY KEY (user_id, service_area_id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (service_area_id) REFERENCES service_areas(id)
);

-- 停车区表
CREATE TABLE parking_zones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_area_id INTEGER NOT NULL,
  name VARCHAR(50) NOT NULL,
  vehicle_type VARCHAR(20) NOT NULL CHECK (vehicle_type IN ('car', 'truck', 'bus', 'all')),
  total_spots INTEGER NOT NULL,
  FOREIGN KEY (service_area_id) REFERENCES service_areas(id)
);

-- 停车位表
CREATE TABLE parking_spots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  zone_id INTEGER NOT NULL,
  spot_number VARCHAR(20) NOT NULL,
  status VARCHAR(20) DEFAULT 'available' CHECK (status IN ('available', 'locked', 'occupied', 'maintenance')),
  locked_by VARCHAR(50),
  locked_at DATETIME,
  locked_expire_at DATETIME,
  occupied_by VARCHAR(50),
  occupied_at DATETIME,
  FOREIGN KEY (zone_id) REFERENCES parking_zones(id)
);

-- 车辆识别记录表
CREATE TABLE vehicle_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  plate_number VARCHAR(20) NOT NULL,
  vehicle_type VARCHAR(20) NOT NULL CHECK (vehicle_type IN ('car', 'truck', 'bus')),
  service_area_id INTEGER NOT NULL,
  entry_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  exit_time DATETIME,
  recommended_zone_id INTEGER,
  image_url VARCHAR(255),
  FOREIGN KEY (service_area_id) REFERENCES service_areas(id),
  FOREIGN KEY (recommended_zone_id) REFERENCES parking_zones(id)
);

-- 充电柱表
CREATE TABLE chargers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_area_id INTEGER NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  power_type VARCHAR(20) NOT NULL CHECK (power_type IN ('fast', 'slow')),
  power_kw DECIMAL(5,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'available' CHECK (status IN ('available', 'charging', 'reserved', 'fault', 'maintenance')),
  current_power DECIMAL(5,2) DEFAULT 0,
  location VARCHAR(100),
  FOREIGN KEY (service_area_id) REFERENCES service_areas(id)
);

-- 油品价格表
CREATE TABLE fuel_prices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_area_id INTEGER NOT NULL,
  fuel_type VARCHAR(20) NOT NULL,
  price DECIMAL(8,2) NOT NULL,
  stock DECIMAL(10,2),
  update_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (service_area_id) REFERENCES service_areas(id)
);

-- 预约表
CREATE TABLE reservations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type VARCHAR(20) NOT NULL CHECK (type IN ('charge', 'fuel', 'parking')),
  resource_id INTEGER NOT NULL,
  vehicle_id INTEGER NOT NULL,
  user_id INTEGER,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled', 'expired')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  expire_at DATETIME NOT NULL,
  FOREIGN KEY (vehicle_id) REFERENCES vehicle_entries(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 充电记录表
CREATE TABLE charge_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  charger_id INTEGER NOT NULL,
  vehicle_id INTEGER NOT NULL,
  start_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  end_time DATETIME,
  start_kwh DECIMAL(10,2) DEFAULT 0,
  end_kwh DECIMAL(10,2),
  total_kwh DECIMAL(10,2),
  cost DECIMAL(10,2),
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'stopped')),
  FOREIGN KEY (charger_id) REFERENCES chargers(id),
  FOREIGN KEY (vehicle_id) REFERENCES vehicle_entries(id)
);

-- 商铺表
CREATE TABLE shops (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_area_id INTEGER NOT NULL,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  manager_id INTEGER,
  status VARCHAR(20) DEFAULT 'active',
  FOREIGN KEY (service_area_id) REFERENCES service_areas(id)
);

-- 菜品表
CREATE TABLE dishes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id INTEGER NOT NULL,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(50),
  price DECIMAL(8,2) NOT NULL,
  image_url VARCHAR(255),
  description TEXT,
  sales_count INTEGER DEFAULT 0,
  is_recommended BOOLEAN DEFAULT 0,
  status VARCHAR(20) DEFAULT 'available',
  FOREIGN KEY (shop_id) REFERENCES shops(id)
);

-- 订单表
CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no VARCHAR(50) UNIQUE NOT NULL,
  shop_id INTEGER NOT NULL,
  user_id INTEGER,
  total_amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'preparing', 'ready', 'completed', 'cancelled', 'expired')),
  takeaway BOOLEAN DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  ready_at DATETIME,
  pickup_deadline DATETIME,
  picked_up_at DATETIME,
  cancel_reason TEXT,
  FOREIGN KEY (shop_id) REFERENCES shops(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 订单项表
CREATE TABLE order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  dish_id INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(8,2) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (dish_id) REFERENCES dishes(id)
);

-- 卫生间表
CREATE TABLE restrooms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_area_id INTEGER NOT NULL,
  name VARCHAR(50) NOT NULL,
  location VARCHAR(100),
  gender VARCHAR(10) CHECK (gender IN ('male', 'female', 'unisex')),
  total_stalls INTEGER NOT NULL,
  FOREIGN KEY (service_area_id) REFERENCES service_areas(id)
);

-- 厕位表
CREATE TABLE stalls (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  restroom_id INTEGER NOT NULL,
  stall_number VARCHAR(20) NOT NULL,
  status VARCHAR(20) DEFAULT 'available' CHECK (status IN ('available', 'occupied', 'maintenance', 'cleaning')),
  occupied_since DATETIME,
  FOREIGN KEY (restroom_id) REFERENCES restrooms(id)
);

-- 卫生间使用记录表
CREATE TABLE usage_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  restroom_id INTEGER NOT NULL,
  stall_id INTEGER,
  start_time DATETIME DEFAULT CURRENT_TIMESTAMP,
  end_time DATETIME,
  FOREIGN KEY (restroom_id) REFERENCES restrooms(id),
  FOREIGN KEY (stall_id) REFERENCES stalls(id)
);

-- 设备表
CREATE TABLE devices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_area_id INTEGER NOT NULL,
  qr_code VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('lighting', 'monitoring', 'fire', 'other')),
  location VARCHAR(100),
  install_date DATE,
  last_check_date DATE,
  status VARCHAR(20) DEFAULT 'normal' CHECK (status IN ('normal', 'fault', 'maintenance')),
  FOREIGN KEY (service_area_id) REFERENCES service_areas(id)
);

-- 巡检任务表
CREATE TABLE inspection_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_id INTEGER NOT NULL,
  inspector_id INTEGER,
  scheduled_date DATE NOT NULL,
  scheduled_time TIME,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'completed', 'abnormal')),
  checkin_time DATETIME,
  checkin_location VARCHAR(255),
  result TEXT,
  has_abnormality BOOLEAN DEFAULT 0,
  abnormality_description TEXT,
  completed_at DATETIME,
  FOREIGN KEY (device_id) REFERENCES devices(id),
  FOREIGN KEY (inspector_id) REFERENCES users(id)
);

-- 工单表
CREATE TABLE work_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no VARCHAR(50) UNIQUE NOT NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('cleaning', 'repair', 'maintenance')),
  source VARCHAR(20) NOT NULL CHECK (source IN ('automatic', 'manual', 'inspection')),
  source_id INTEGER,
  priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  title VARCHAR(200) NOT NULL,
  description TEXT,
  handler_id INTEGER,
  manager_id INTEGER,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'processing', 'completed', 'escalated', 'closed')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  deadline DATETIME,
  accepted_at DATETIME,
  completed_at DATETIME,
  escalated_at DATETIME,
  escalate_reason TEXT,
  close_remark TEXT,
  FOREIGN KEY (handler_id) REFERENCES users(id),
  FOREIGN KEY (manager_id) REFERENCES users(id)
);

-- 系统配置表
CREATE TABLE system_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  config_key VARCHAR(100) UNIQUE NOT NULL,
  config_value TEXT NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 初始化系统配置
INSERT INTO system_config (config_key, config_value, description) VALUES
('parking_lock_duration', '900', '车位锁定时长（秒），默认15分钟'),
('order_pickup_timeout', '1800', '订单取餐超时时间（秒），默认30分钟'),
('work_order_timeout', '172800', '工单处理超时时间（秒），默认48小时'),
('restroom_cleaning_interval', '3600', '卫生间保洁间隔（秒），默认1小时'),
('restroom_usage_threshold', '50', '卫生间使用频次阈值，触发保洁'),
('dashboard_refresh_interval', '5000', '首页大屏刷新间隔（毫秒），默认5秒');

-- 初始化管理员账户
INSERT INTO users (username, password_hash, name, role) VALUES
('admin', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '系统管理员', 'admin');
```
