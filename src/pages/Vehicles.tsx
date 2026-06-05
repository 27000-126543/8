import { useState, useEffect, useMemo } from 'react';
import {
  Car,
  Truck,
  MapPin,
  Search,
  Filter,
  Clock,
  Lock,
  Unlock,
  CheckCircle,
  XCircle,
  Plus,
  RefreshCw,
  AlertCircle,
  Map,
  X,
  Camera,
  ChevronDown,
} from 'lucide-react';
import { api } from '../utils/api';
import type { VehicleEntry, ParkingSpot, ParkingZone, VehicleType, ParkingSpotStatus } from '../../shared/types';

type TabType = 'list' | 'parking';

interface VehicleWithColor extends VehicleEntry {
  color: string;
  parkingArea: string;
  status: 'parked' | 'parking' | 'left';
}

interface VehicleListResponse {
  list: VehicleEntry[];
  total: number;
  page: number;
  pageSize: number;
}

interface ParkingSpotsResponse {
  spots: ParkingSpot[];
  zones: ParkingZone[];
}

interface RecommendParkingResponse {
  zones: (ParkingZone & { availableSpots: number })[];
  bestZone: (ParkingZone & { availableSpots: number }) | null;
}

const VEHICLE_COLORS = ['黑色', '白色', '银色', '灰色', '红色', '蓝色', '绿色', '黄色'];

const getVehicleTypeLabel = (type: VehicleType) => {
  const labels = {
    car: '小车',
    truck: '货车',
    bus: '客车',
  };
  return labels[type] || type;
};

const getVehicleTypeIcon = (type: VehicleType) => {
  return type === 'truck' || type === 'bus' ? (
    <Truck className="w-5 h-5" />
  ) : (
    <Car className="w-5 h-5" />
  );
};

const getSpotStatusColor = (status: ParkingSpotStatus) => {
  const colors = {
    available: 'bg-green-500',
    locked: 'bg-yellow-500',
    occupied: 'bg-blue-500',
    maintenance: 'bg-gray-400',
  };
  return colors[status] || 'bg-gray-400';
};

const getSpotStatusLabel = (status: ParkingSpotStatus) => {
  const labels = {
    available: '空闲',
    locked: '已锁定',
    occupied: '已占用',
    maintenance: '不可用',
  };
  return labels[status] || status;
};

const Vehicles = () => {
  const [activeTab, setActiveTab] = useState<TabType>('list');
  const [vehicles, setVehicles] = useState<VehicleWithColor[]>([]);
  const [parkingSpots, setParkingSpots] = useState<ParkingSpot[]>([]);
  const [parkingZones, setParkingZones] = useState<ParkingZone[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<VehicleType | ''>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterZone, setFilterZone] = useState<string>('');
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [entryPlateNumber, setEntryPlateNumber] = useState('');
  const [entryVehicleType, setEntryVehicleType] = useState<VehicleType>('car');
  const [entryError, setEntryError] = useState('');
  const [entryLoading, setEntryLoading] = useState(false);
  const [selectedSpot, setSelectedSpot] = useState<ParkingSpot | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [lockVehicleId, setLockVehicleId] = useState('');
  const [countdownSpots, setCountdownSpots] = useState<Record<number, number>>({});

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      const res = await api.vehicle.getVehicles();
      if (res.code === 0 && res.data) {
        const data = res.data as VehicleListResponse;
        const vehiclesWithColor: VehicleWithColor[] = data.list.map((v: VehicleEntry) => ({
          ...v,
          color: VEHICLE_COLORS[Math.floor(Math.random() * VEHICLE_COLORS.length)],
          parkingArea: v.recommendedZoneId ? parkingZones.find(z => z.id === v.recommendedZoneId)?.name || '待分配' : '待分配',
          status: v.exitTime ? 'left' : v.recommendedZoneId ? 'parked' : 'parking',
        }));
        setVehicles(vehiclesWithColor);
      }
    } catch (err) {
      console.error('获取车辆列表失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchParkingData = async () => {
    try {
      setLoading(true);
      const res = await api.vehicle.getParkingSpots();
      if (res.code === 0 && res.data) {
        const data = res.data as ParkingSpotsResponse;
        setParkingSpots(data.spots || []);
        setParkingZones(data.zones || []);
      }
    } catch (err) {
      console.error('获取停车数据失败:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
    fetchParkingData();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      const newCountdowns: Record<number, number> = {};
      parkingSpots.forEach(spot => {
        if (spot.status === 'locked' && spot.lockedExpireAt) {
          const expireTime = new Date(spot.lockedExpireAt).getTime();
          const remaining = Math.max(0, Math.floor((expireTime - now) / 1000));
          if (remaining > 0) {
            newCountdowns[spot.id] = remaining;
          }
        }
      });
      setCountdownSpots(newCountdowns);
    }, 1000);
    return () => clearInterval(timer);
  }, [parkingSpots]);

  const formatTime = (timeStr: string) => {
    return new Date(timeStr).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusBadge = (status: VehicleWithColor['status']) => {
    const styles = {
      parked: 'bg-green-100 text-green-600',
      parking: 'bg-blue-100 text-blue-600',
      left: 'bg-gray-100 text-gray-600',
    };
    const labels = {
      parked: '已停放',
      parking: '待停放',
      left: '已离场',
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  const filteredVehicles = useMemo(() => {
    return vehicles.filter(v => {
      const matchSearch = v.plateNumber.toLowerCase().includes(searchQuery.toLowerCase());
      const matchType = filterType ? v.vehicleType === filterType : true;
      const matchStatus = filterStatus ? v.status === filterStatus : true;
      return matchSearch && matchType && matchStatus;
    });
  }, [vehicles, searchQuery, filterType, filterStatus]);

  const handleVehicleEntry = async () => {
    if (!entryPlateNumber.trim()) {
      setEntryError('请输入车牌号');
      return;
    }
    try {
      setEntryLoading(true);
      setEntryError('');
      const res = await api.vehicle.vehicleEntry(entryPlateNumber);
      if (res.code === 0) {
        setShowEntryModal(false);
        setEntryPlateNumber('');
        fetchVehicles();
        fetchParkingData();
      } else {
        setEntryError(res.message || '入场登记失败');
      }
    } catch {
      setEntryError('系统错误，请稍后重试');
    } finally {
      setEntryLoading(false);
    }
  };

  const handleLockSpot = async (spot: ParkingSpot) => {
    if (!lockVehicleId) {
      alert('请先选择车辆');
      return;
    }
    try {
      setActionLoading(`lock-${spot.id}`);
      const res = await api.vehicle.lockParkingSpot(String(spot.id), 15);
      if (res.code === 0) {
        fetchParkingData();
        setSelectedSpot(null);
        setLockVehicleId('');
      } else {
        alert(res.message || '锁定失败');
      }
    } catch {
      alert('系统错误');
    } finally {
      setActionLoading(null);
    }
  };

  const handleUnlockSpot = async (spot: ParkingSpot) => {
    try {
      setActionLoading(`unlock-${spot.id}`);
      const res = await api.vehicle.unlockParkingSpot(String(spot.id));
      if (res.code === 0) {
        fetchParkingData();
      } else {
        alert(res.message || '解锁失败');
      }
    } catch {
      alert('系统错误');
    } finally {
      setActionLoading(null);
    }
  };

  const handleConfirmSpot = async (spot: ParkingSpot) => {
    try {
      setActionLoading(`confirm-${spot.id}`);
      const res = await api.vehicle.confirmParkingSpot(String(spot.id));
      if (res.code === 0) {
        fetchParkingData();
        fetchVehicles();
      } else {
        alert(res.message || '确认失败');
      }
    } catch {
      alert('系统错误');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRecommendParking = async (vehicleId: string) => {
    try {
      setActionLoading(`recommend-${vehicleId}`);
      const res = await api.vehicle.recommendParking(vehicleId);
      if (res.code === 0 && res.data) {
        const data = res.data as RecommendParkingResponse;
        alert(`推荐停车区域: ${data.bestZone?.name || '无推荐区域'}\n空闲车位: ${data.bestZone?.availableSpots || 0}`);
      }
    } catch {
      alert('系统错误');
    } finally {
      setActionLoading(null);
    }
  };

  const truckSpots = useMemo(() => {
    const truckZone = parkingZones.find(z => z.vehicleType === 'truck');
    return parkingSpots.filter(s => s.zoneId === truckZone?.id);
  }, [parkingSpots, parkingZones]);

  const carSpots = useMemo(() => {
    const carZones = parkingZones.filter(z => z.vehicleType === 'car' || z.vehicleType === 'all');
    return parkingSpots.filter(s => carZones.some(z => z.id === s.zoneId));
  }, [parkingSpots, parkingZones]);

  const stats = useMemo(() => {
    const available = parkingSpots.filter(s => s.status === 'available').length;
    const locked = parkingSpots.filter(s => s.status === 'locked').length;
    const occupied = parkingSpots.filter(s => s.status === 'occupied').length;
    const maintenance = parkingSpots.filter(s => s.status === 'maintenance').length;
    return { available, locked, occupied, maintenance, total: parkingSpots.length };
  }, [parkingSpots]);

  const SpotCard = ({ spot }: { spot: ParkingSpot }) => {
    const isSelected = selectedSpot?.id === spot.id;
    const countdown = countdownSpots[spot.id];

    return (
      <div
        key={spot.id}
        onClick={() => spot.status === 'available' && setSelectedSpot(spot)}
        className={`
          relative p-3 rounded-lg border-2 transition-all
          ${spot.status === 'available' ? 'cursor-pointer hover:scale-105' : 'cursor-default'}
          ${isSelected ? 'border-primary-500 ring-2 ring-primary-200' : 'border-gray-200'}
        `}
      >
        <div className={`w-full h-16 rounded-md ${getSpotStatusColor(spot.status)} flex items-center justify-center`}>
          <span className="text-white font-bold text-sm">{spot.spotNumber}</span>
        </div>
        <p className="text-xs text-center mt-2 text-gray-600">{getSpotStatusLabel(spot.status)}</p>
        {countdown !== undefined && countdown > 0 && (
          <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
            {formatCountdown(countdown)}
          </div>
        )}
        {spot.status === 'locked' && (
          <div className="absolute top-1 left-1">
            <Lock className="w-4 h-4 text-white" />
          </div>
        )}
        {spot.status === 'occupied' && (
          <div className="absolute top-1 left-1">
            <Car className="w-4 h-4 text-white" />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900/5 via-primary-800/5 to-primary-700/5">
      <div className="bg-gradient-to-r from-primary-800 to-primary-600 p-6 rounded-b-3xl shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
              <Car className="w-8 h-8" />
              车辆管理
            </h1>
            <p className="text-primary-200 text-sm mt-1">实时监控车辆进出与停车状态</p>
          </div>
          <button
            onClick={() => setShowEntryModal(true)}
            className="flex items-center gap-2 px-6 py-3 bg-accent-300 hover:bg-accent-400 text-primary-800 font-semibold rounded-xl transition shadow-lg"
          >
            <Plus className="w-5 h-5" />
            入场登记
          </button>
        </div>
      </div>

      <div className="p-6">
        <div className="bg-white rounded-2xl shadow-lg p-2 mb-6 inline-flex">
          <button
            onClick={() => setActiveTab('list')}
            className={`px-6 py-3 rounded-xl font-medium transition flex items-center gap-2 ${
              activeTab === 'list'
                ? 'bg-primary-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Car className="w-5 h-5" />
            车辆列表
          </button>
          <button
            onClick={() => setActiveTab('parking')}
            className={`px-6 py-3 rounded-xl font-medium transition flex items-center gap-2 ${
              activeTab === 'parking'
                ? 'bg-primary-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Map className="w-5 h-5" />
            停车管理
          </button>
        </div>

        {activeTab === 'list' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex-1 min-w-64">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="搜索车牌号..."
                      className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Filter className="w-5 h-5 text-gray-400" />
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value as VehicleType | '')}
                    className="px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition"
                  >
                    <option value="">全部车型</option>
                    <option value="car">小车</option>
                    <option value="truck">货车</option>
                    <option value="bus">客车</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition"
                  >
                    <option value="">全部状态</option>
                    <option value="parked">已停放</option>
                    <option value="parking">待停放</option>
                    <option value="left">已离场</option>
                  </select>
                </div>
                <button
                  onClick={fetchVehicles}
                  className="p-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition"
                >
                  <RefreshCw className={`w-5 h-5 text-gray-500 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              {loading ? (
                <div className="p-12 text-center text-gray-500">
                  <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-primary-500" />
                  加载中...
                </div>
              ) : filteredVehicles.length === 0 ? (
                <div className="p-12 text-center text-gray-500">
                  <AlertCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  暂无车辆数据
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gradient-to-r from-primary-800 to-primary-600 text-white">
                      <tr>
                        <th className="px-6 py-4 text-left text-sm font-semibold">车牌号</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold">车型</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold">颜色</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold">入场时间</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold">状态</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold">停车区域</th>
                        <th className="px-6 py-4 text-left text-sm font-semibold">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredVehicles.map((vehicle) => (
                        <tr key={vehicle.id} className="hover:bg-primary-50/50 transition">
                          <td className="px-6 py-4">
                            <span className="font-mono font-semibold text-primary-700 bg-primary-100 px-3 py-1 rounded-lg">
                              {vehicle.plateNumber}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <span className="text-primary-600">
                                {getVehicleTypeIcon(vehicle.vehicleType)}
                              </span>
                              <span className="text-gray-700">{getVehicleTypeLabel(vehicle.vehicleType)}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-gray-700">{vehicle.color}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 text-gray-600">
                              <Clock className="w-4 h-4" />
                              {formatTime(vehicle.entryTime)}
                            </div>
                          </td>
                          <td className="px-6 py-4">{getStatusBadge(vehicle.status)}</td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 text-gray-700">
                              <MapPin className="w-4 h-4 text-accent-500" />
                              {vehicle.parkingArea}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              {vehicle.status === 'parking' && (
                                <button
                                  onClick={() => handleRecommendParking(String(vehicle.id))}
                                  disabled={actionLoading === `recommend-${vehicle.id}`}
                                  className="px-4 py-2 bg-primary-100 hover:bg-primary-200 text-primary-700 rounded-lg text-sm font-medium transition disabled:opacity-50"
                                >
                                  {actionLoading === `recommend-${vehicle.id}` ? '加载中...' : '推荐车位'}
                                </button>
                              )}
                              {vehicle.status === 'parked' && (
                                <span className="text-sm text-gray-500">已停放</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'parking' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">总车位</p>
                    <p className="text-3xl font-bold text-gray-800 mt-1">{stats.total}</p>
                  </div>
                  <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-primary-600" />
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">空闲</p>
                    <p className="text-3xl font-bold text-green-600 mt-1">{stats.available}</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-green-500" />
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">已锁定</p>
                    <p className="text-3xl font-bold text-yellow-600 mt-1">{stats.locked}</p>
                  </div>
                  <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                    <Lock className="w-6 h-6 text-yellow-500" />
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm">已占用</p>
                    <p className="text-3xl font-bold text-blue-600 mt-1">{stats.occupied}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Car className="w-6 h-6 text-blue-500" />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-4">
              <div className="flex flex-wrap items-center gap-6 justify-center">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-green-500"></div>
                  <span className="text-sm text-gray-600">空闲</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-yellow-500"></div>
                  <span className="text-sm text-gray-600">已锁定</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-blue-500"></div>
                  <span className="text-sm text-gray-600">已占用</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-gray-400"></div>
                  <span className="text-sm text-gray-600">不可用</span>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <Filter className="w-5 h-5 text-gray-400" />
                  <select
                    value={filterZone}
                    onChange={(e) => setFilterZone(e.target.value)}
                    className="px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition text-sm"
                  >
                    <option value="">全部区域</option>
                    {parkingZones.map(zone => (
                      <option key={zone.id} value={zone.name}>{zone.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {truckSpots.length > 0 && (!filterZone || filterZone.includes('货车')) && (
                <div className="bg-white rounded-2xl shadow-lg p-6">
                  <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                    <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                      <Truck className="w-6 h-6 text-orange-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-800">货车区</h3>
                      <p className="text-sm text-gray-500">
                        空闲 {truckSpots.filter(s => s.status === 'available').length} / 共 {truckSpots.length}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                    {truckSpots.map(spot => (
                      <SpotCard key={spot.id} spot={spot} />
                    ))}
                  </div>
                </div>
              )}

              {carSpots.length > 0 && (!filterZone || filterZone.includes('小车')) && (
                <div className="bg-white rounded-2xl shadow-lg p-6">
                  <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                      <Car className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-800">小车区</h3>
                      <p className="text-sm text-gray-500">
                        空闲 {carSpots.filter(s => s.status === 'available').length} / 共 {carSpots.length}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                    {carSpots.map(spot => (
                      <SpotCard key={spot.id} spot={spot} />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {selectedSpot && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-gray-800">车位操作</h3>
                    <button
                      onClick={() => setSelectedSpot(null)}
                      className="p-2 hover:bg-gray-100 rounded-lg transition"
                    >
                      <X className="w-5 h-5 text-gray-500" />
                    </button>
                  </div>
                  <div className="space-y-4 mb-6">
                    <div className="bg-primary-50 rounded-xl p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">车位编号</span>
                        <span className="font-bold text-primary-700">{selectedSpot.spotNumber}</span>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-gray-600">所在区域</span>
                        <span className="font-medium text-gray-800">{selectedSpot.zoneName}</span>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-gray-600">当前状态</span>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSpotStatusColor(selectedSpot.status)} text-white`}>
                          {getSpotStatusLabel(selectedSpot.status)}
                        </span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">选择车辆</label>
                      <div className="relative">
                        <select
                          value={lockVehicleId}
                          onChange={(e) => setLockVehicleId(e.target.value)}
                          className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition appearance-none pr-10"
                        >
                          <option value="">请选择车辆</option>
                          {vehicles.filter(v => v.status === 'parking').map(v => (
                            <option key={v.id} value={String(v.id)}>
                              {v.plateNumber} - {getVehicleTypeLabel(v.vehicleType)}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleLockSpot(selectedSpot)}
                      disabled={actionLoading === `lock-${selectedSpot.id}` || !lockVehicleId}
                      className="flex-1 py-3 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      <Lock className="w-5 h-5" />
                      {actionLoading === `lock-${selectedSpot.id}` ? '锁定中...' : '锁定车位(15分钟)'}
                    </button>
                    <button
                      onClick={() => setSelectedSpot(null)}
                      className="px-6 py-3 border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold rounded-xl transition"
                    >
                      取消
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-lg font-bold text-gray-800 mb-4">锁定车位管理</h3>
              {parkingSpots.filter(s => s.status === 'locked').length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <Unlock className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  暂无锁定车位
                </div>
              ) : (
                <div className="space-y-3">
                  {parkingSpots.filter(s => s.status === 'locked').map(spot => (
                    <div key={spot.id} className="flex items-center justify-between p-4 bg-yellow-50 rounded-xl">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                          <Lock className="w-5 h-5 text-yellow-600" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800">{spot.spotNumber}</p>
                          <p className="text-sm text-gray-500">{spot.zoneName}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        {countdownSpots[spot.id] !== undefined && (
                          <div className="text-right">
                            <p className="text-lg font-bold text-red-500 font-mono">
                              {formatCountdown(countdownSpots[spot.id])}
                            </p>
                            <p className="text-xs text-gray-500">剩余时间</p>
                          </div>
                        )}
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleConfirmSpot(spot)}
                            disabled={actionLoading === `confirm-${spot.id}`}
                            className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm font-medium transition disabled:opacity-50"
                          >
                            {actionLoading === `confirm-${spot.id}` ? '确认中...' : '确认到位'}
                          </button>
                          <button
                            onClick={() => handleUnlockSpot(spot)}
                            disabled={actionLoading === `unlock-${spot.id}`}
                            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition disabled:opacity-50"
                          >
                            {actionLoading === `unlock-${spot.id}` ? '解锁中...' : '解锁'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {showEntryModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">车辆入场登记</h3>
              <button
                onClick={() => {
                  setShowEntryModal(false);
                  setEntryError('');
                  setEntryPlateNumber('');
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">车牌号</label>
                <input
                  type="text"
                  value={entryPlateNumber}
                  onChange={(e) => setEntryPlateNumber(e.target.value.toUpperCase())}
                  placeholder="请输入车牌号，如：京A12345"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition font-mono text-lg text-center tracking-widest"
                  maxLength={10}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">车型识别</label>
                <div className="grid grid-cols-3 gap-3">
                  {(['car', 'truck', 'bus'] as VehicleType[]).map(type => (
                    <button
                      key={type}
                      onClick={() => setEntryVehicleType(type)}
                      className={`p-4 rounded-xl border-2 transition flex flex-col items-center gap-2 ${
                        entryVehicleType === type
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <span className={entryVehicleType === type ? 'text-primary-600' : 'text-gray-400'}>
                        {getVehicleTypeIcon(type)}
                      </span>
                      <span className={`text-sm font-medium ${
                        entryVehicleType === type ? 'text-primary-700' : 'text-gray-600'
                      }`}>
                        {getVehicleTypeLabel(type)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="bg-primary-50 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <Camera className="w-5 h-5 text-primary-500 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-primary-800">车型识别</p>
                    <p className="text-xs text-primary-600 mt-1">
                      系统将自动识别车型并推荐合适的停车区域
                    </p>
                  </div>
                </div>
              </div>
              {entryError && (
                <div className="p-3 bg-red-50 text-red-600 rounded-xl text-sm flex items-center gap-2">
                  <XCircle className="w-4 h-4" />
                  {entryError}
                </div>
              )}
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={handleVehicleEntry}
                disabled={entryLoading || !entryPlateNumber.trim()}
                className="flex-1 py-3 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {entryLoading ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : (
                  <CheckCircle className="w-5 h-5" />
                )}
                {entryLoading ? '登记中...' : '确认入场'}
              </button>
              <button
                onClick={() => {
                  setShowEntryModal(false);
                  setEntryError('');
                  setEntryPlateNumber('');
                }}
                className="px-6 py-3 border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold rounded-xl transition"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Vehicles;
