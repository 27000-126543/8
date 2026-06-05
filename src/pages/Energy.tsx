import { useState, useEffect } from 'react';
import { api } from '../utils/api';
import type { Charger, FuelPrice, ChargerStats, ChargeSession, Reservation } from '../../shared/types';
import {
  Zap,
  Fuel,
  Clock,
  Battery,
  MapPin,
  Calendar,
  Play,
  Square,
  TrendingUp,
  TrendingDown,
  Loader2,
  AlertCircle,
  CheckCircle,
  XCircle,
  BarChart3,
  Gauge,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  Legend,
} from 'recharts';

type TabType = 'charger' | 'fuel';

interface ChargersResponse {
  chargers: Charger[];
  statistics: ChargerStats;
}

interface FuelPricesResponse {
  prices: FuelPrice[];
  updateTime: number;
}

const Energy = () => {
  const [activeTab, setActiveTab] = useState<TabType>('charger');
  const [chargers, setChargers] = useState<Charger[]>([]);
  const [chargerStats, setChargerStats] = useState<ChargerStats | null>(null);
  const [fuelPrices, setFuelPrices] = useState<FuelPrice[]>([]);
  const [fuelUpdateTime, setFuelUpdateTime] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [selectedVehicleId] = useState('1');
  const [activeSessions, setActiveSessions] = useState<Map<number, ChargeSession>>(new Map());

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [chargersRes, fuelRes] = await Promise.all([
        api.energy.getChargers(),
        api.energy.getFuelPrices(),
      ]);

      if (chargersRes.code === 200) {
        const data = chargersRes.data as ChargersResponse;
        setChargers(data.chargers);
        setChargerStats(data.statistics);
      }

      if (fuelRes.code === 200) {
        const data = fuelRes.data as FuelPricesResponse;
        setFuelPrices(data.prices);
        setFuelUpdateTime(data.updateTime);
      }
    } catch (error) {
      console.error('Load data error:', error);
      showMessage('error', '数据加载失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleReserve = async (type: 'charging' | 'fuel', resourceId: string) => {
    try {
      setActionLoading(`reserve-${resourceId}`);
      const reserveType = type === 'charging' ? 'charging' : 'fuel';
      const res = await api.energy.reserve(reserveType, resourceId, selectedVehicleId);
      if (res.code === 200) {
        showMessage('success', '预约成功');
        loadData();
      } else {
        showMessage('error', res.message || '预约失败');
      }
    } catch (error) {
      showMessage('error', '预约失败，请稍后重试');
    } finally {
      setActionLoading(null);
    }
  };

  const handleStartCharging = async (chargerId: string) => {
    try {
      setActionLoading(`start-${chargerId}`);
      const res = await fetch(`http://localhost:3001/api/energy/chargers/${chargerId}/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ vehicleId: selectedVehicleId }),
      });
      const data = await res.json();
      if (data.code === 200) {
        setActiveSessions(prev => new Map(prev).set(Number(chargerId), data.data.session));
        showMessage('success', '开始充电');
        loadData();
      } else {
        showMessage('error', data.message || '启动充电失败');
      }
    } catch (error) {
      showMessage('error', '启动充电失败，请稍后重试');
    } finally {
      setActionLoading(null);
    }
  };

  const handleStopCharging = async (chargerId: string) => {
    try {
      setActionLoading(`stop-${chargerId}`);
      const session = activeSessions.get(Number(chargerId));
      const res = await fetch(`http://localhost:3001/api/energy/chargers/${chargerId}/stop`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ sessionId: session?.id }),
      });
      const data = await res.json();
      if (data.code === 200) {
        showMessage('success', `充电结束，费用：¥${data.data.cost.toFixed(2)}`);
        setActiveSessions(prev => {
          const newMap = new Map(prev);
          newMap.delete(Number(chargerId));
          return newMap;
        });
        loadData();
      } else {
        showMessage('error', data.message || '结束充电失败');
      }
    } catch (error) {
      showMessage('error', '结束充电失败，请稍后重试');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusConfig = (status: Charger['status']) => {
    const configs = {
      available: { color: 'bg-green-500', text: '空闲', textColor: 'text-green-500', bgColor: 'bg-green-50', borderColor: 'border-green-200' },
      charging: { color: 'bg-blue-500', text: '充电中', textColor: 'text-blue-500', bgColor: 'bg-blue-50', borderColor: 'border-blue-200' },
      reserved: { color: 'bg-yellow-500', text: '已预约', textColor: 'text-yellow-600', bgColor: 'bg-yellow-50', borderColor: 'border-yellow-200' },
      fault: { color: 'bg-red-500', text: '故障', textColor: 'text-red-500', bgColor: 'bg-red-50', borderColor: 'border-red-200' },
      maintenance: { color: 'bg-gray-500', text: '维护中', textColor: 'text-gray-500', bgColor: 'bg-gray-50', borderColor: 'border-gray-200' },
    };
    return configs[status] || configs.available;
  };

  const getChargingDuration = (startTime: string) => {
    const start = new Date(startTime).getTime();
    const now = Date.now();
    const diff = now - start;
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    return `${hours}小时${minutes}分钟`;
  };

  const getCurrentBattery = (charger: Charger, session?: ChargeSession) => {
    if (!session) return 0;
    const durationHours = (Date.now() - new Date(session.startTime).getTime()) / 3600000;
    const chargedKwh = charger.powerKw * durationHours * 0.8;
    return Math.min(100, Math.round(20 + chargedKwh * 5));
  };

  const calculateCost = (charger: Charger, session?: ChargeSession) => {
    if (!session) return '0.00';
    const durationHours = (Date.now() - new Date(session.startTime).getTime()) / 3600000;
    const chargedKwh = charger.powerKw * durationHours * 0.8;
    const cost = chargedKwh * 1.5;
    return cost.toFixed(2);
  };

  const generatePriceTrendData = (basePrice: number) => {
    const data = [];
    let currentPrice = basePrice;
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const change = (Math.random() - 0.5) * 0.3;
      currentPrice = Math.max(basePrice - 0.5, Math.min(basePrice + 0.5, currentPrice + change));
      data.push({
        date: `${date.getMonth() + 1}/${date.getDate()}`,
        price: Number(currentPrice.toFixed(2)),
      });
    }
    return data;
  };

  const getPriceChange = (prices: { price: number }[]) => {
    if (prices.length < 2) return { value: 0, isUp: true };
    const latest = prices[prices.length - 1].price;
    const previous = prices[prices.length - 2].price;
    const diff = latest - previous;
    return {
      value: Math.abs(diff),
      isUp: diff >= 0,
    };
  };

  const StatCard = ({
    title,
    value,
    icon,
    unit,
    color = 'primary',
  }: {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    unit?: string;
    color?: 'primary' | 'accent' | 'success' | 'warning' | 'danger';
  }) => {
    const colorClasses = {
      primary: 'bg-primary-100 text-primary-600',
      accent: 'bg-accent-100 text-accent-500',
      success: 'bg-green-100 text-green-600',
      warning: 'bg-yellow-100 text-yellow-600',
      danger: 'bg-red-100 text-red-600',
    };

    return (
      <div className="bg-gradient-to-br from-white to-primary-50/30 rounded-2xl p-5 shadow-lg border border-primary-100/50 hover:shadow-xl transition-all duration-300">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-gray-500 text-sm mb-1">{title}</p>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-primary-800">{value}</span>
              {unit && <span className="text-gray-400 text-sm">{unit}</span>}
            </div>
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClasses[color]} shadow-inner`}>
            {icon}
          </div>
        </div>
      </div>
    );
  };

  const ChargerCard = ({ charger }: { charger: Charger }) => {
    const statusConfig = getStatusConfig(charger.status);
    const session = activeSessions.get(charger.id);
    const battery = getCurrentBattery(charger, session);
    const cost = calculateCost(charger, session);

    return (
      <div className={`bg-white rounded-2xl p-5 shadow-lg border-2 ${statusConfig.borderColor} hover:shadow-xl transition-all duration-300`}>
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-lg font-bold text-gray-800">{charger.code}</h3>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium text-white ${statusConfig.color}`}>
                {statusConfig.text}
              </span>
            </div>
            <div className="flex items-center gap-1 text-gray-500 text-sm">
              <MapPin className="w-3.5 h-3.5" />
              <span>{charger.location}</span>
            </div>
          </div>
          <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${statusConfig.bgColor}`}>
            <Zap className={`w-7 h-7 ${statusConfig.textColor}`} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-gray-50 rounded-xl p-3">
            <div className="flex items-center gap-1.5 text-gray-500 text-xs mb-1">
              <Gauge className="w-3.5 h-3.5" />
              <span>功率</span>
            </div>
            <p className="text-lg font-bold text-gray-800">
              {charger.powerKw}<span className="text-sm font-normal text-gray-400">kW</span>
            </p>
            <p className="text-xs text-gray-400">{charger.powerType === 'fast' ? '快充' : '慢充'}</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-3">
            <div className="flex items-center gap-1.5 text-gray-500 text-xs mb-1">
              <Zap className="w-3.5 h-3.5" />
              <span>当前功率</span>
            </div>
            <p className="text-lg font-bold text-gray-800">
              {charger.currentPower.toFixed(1)}<span className="text-sm font-normal text-gray-400">kW</span>
            </p>
          </div>
        </div>

        {charger.status === 'charging' && session && (
          <>
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5 text-gray-500 text-xs">
                  <Battery className="w-3.5 h-3.5" />
                  <span>当前电量</span>
                </div>
                <span className="text-sm font-semibold text-primary-600">{battery}%</span>
              </div>
              <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary-500 to-accent-400 rounded-full transition-all duration-500"
                  style={{ width: `${battery}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-gray-50 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-gray-500 text-xs mb-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>已充电</span>
                </div>
                <p className="text-sm font-bold text-gray-800">{getChargingDuration(session.startTime)}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-gray-500 text-xs mb-1">
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>当前费用</span>
                </div>
                <p className="text-sm font-bold text-accent-500">¥{cost}</p>
              </div>
            </div>
          </>
        )}

        <div className="flex gap-2">
          {charger.status === 'available' && (
            <>
              <button
                onClick={() => handleReserve('charging', String(charger.id))}
                disabled={actionLoading === `reserve-${charger.id}`}
                className="flex-1 py-2.5 px-4 bg-primary-50 hover:bg-primary-100 text-primary-600 font-medium rounded-xl transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {actionLoading === `reserve-${charger.id}` ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Calendar className="w-4 h-4" />
                )}
                预约
              </button>
              <button
                onClick={() => handleStartCharging(String(charger.id))}
                disabled={actionLoading === `start-${charger.id}`}
                className="flex-1 py-2.5 px-4 bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-700 hover:to-primary-600 text-white font-medium rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-primary-500/30 disabled:opacity-50"
              >
                {actionLoading === `start-${charger.id}` ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                开始充电
              </button>
            </>
          )}
          {charger.status === 'reserved' && (
            <button
              onClick={() => handleStartCharging(String(charger.id))}
              disabled={actionLoading === `start-${charger.id}`}
              className="flex-1 py-2.5 px-4 bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-700 hover:to-primary-600 text-white font-medium rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-primary-500/30 disabled:opacity-50"
            >
              {actionLoading === `start-${charger.id}` ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              开始充电
            </button>
          )}
          {charger.status === 'charging' && (
            <button
              onClick={() => handleStopCharging(String(charger.id))}
              disabled={actionLoading === `stop-${charger.id}`}
              className="flex-1 py-2.5 px-4 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 text-white font-medium rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-red-500/30 disabled:opacity-50"
            >
              {actionLoading === `stop-${charger.id}` ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Square className="w-4 h-4" />
              )}
              结束充电
            </button>
          )}
          {charger.status === 'fault' && (
            <div className="flex-1 py-2.5 px-4 bg-red-50 text-red-500 font-medium rounded-xl flex items-center justify-center gap-2">
              <AlertCircle className="w-4 h-4" />
              故障维修中
            </div>
          )}
          {charger.status === 'maintenance' && (
            <div className="flex-1 py-2.5 px-4 bg-gray-100 text-gray-500 font-medium rounded-xl flex items-center justify-center gap-2">
              <AlertCircle className="w-4 h-4" />
              维护中
            </div>
          )}
        </div>
      </div>
    );
  };

  const FuelCard = ({ fuel }: { fuel: FuelPrice }) => {
    const trendData = generatePriceTrendData(fuel.price);
    const priceChange = getPriceChange(trendData);

    return (
      <div className="bg-gradient-to-br from-white to-primary-50/30 rounded-2xl p-6 shadow-lg border border-primary-100/50 hover:shadow-xl transition-all duration-300">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold text-primary-800">{fuel.fuelType}</h3>
            <p className="text-sm text-gray-500 mt-1">库存: {fuel.stock?.toLocaleString()} 升</p>
          </div>
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-accent-100 to-accent-200 flex items-center justify-center shadow-inner">
            <Fuel className="w-7 h-7 text-accent-500" />
          </div>
        </div>

        <div className="flex items-baseline gap-2 mb-3">
          <span className="text-4xl font-bold text-primary-700">¥{fuel.price.toFixed(2)}</span>
          <span className="text-sm text-gray-400">/升</span>
          <div className={`flex items-center gap-1 ml-auto ${priceChange.isUp ? 'text-red-500' : 'text-green-500'}`}>
            {priceChange.isUp ? (
              <TrendingUp className="w-4 h-4" />
            ) : (
              <TrendingDown className="w-4 h-4" />
            )}
            <span className="text-sm font-medium">
              {priceChange.isUp ? '+' : ''}{priceChange.value.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="h-28 mb-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id={`fuelGradient-${fuel.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#285CD0" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#285CD0" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#9CA3AF" />
              <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10 }} stroke="#9CA3AF" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                }}
                formatter={(value: number) => [`¥${value.toFixed(2)}`, '价格']}
              />
              <Area
                type="monotone"
                dataKey="price"
                stroke="#285CD0"
                strokeWidth={2}
                fill={`url(#fuelGradient-${fuel.id})`}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <button
          onClick={() => handleReserve('fuel', String(fuel.id))}
          disabled={actionLoading === `reserve-${fuel.id}`}
          className="w-full py-3 px-4 bg-gradient-to-r from-accent-500 to-accent-400 hover:from-accent-600 hover:to-accent-500 text-white font-semibold rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-accent-500/30 disabled:opacity-50"
        >
          {actionLoading === `reserve-${fuel.id}` ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Calendar className="w-4 h-4" />
          )}
          预约加油
        </button>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-accent-400 animate-spin mx-auto mb-4" />
          <p className="text-white text-lg">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 p-4 md:p-6 lg:p-8">
      {message && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl animate-pulse ${
          message.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
        }`}>
          {message.type === 'success' ? (
            <CheckCircle className="w-5 h-5" />
          ) : (
            <XCircle className="w-5 h-5" />
          )}
          <span className="font-medium">{message.text}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2 flex items-center gap-3">
            <Zap className="w-10 h-10 text-accent-400" />
            能源服务中心
          </h1>
          <p className="text-primary-200 text-lg">智能充电桩 · 实时油价 · 便捷预约</p>
        </div>

        <div className="flex gap-2 md:gap-4 mb-8 p-1 bg-white/10 backdrop-blur-sm rounded-2xl">
          <button
            onClick={() => setActiveTab('charger')}
            className={`flex-1 md:flex-none py-3 md:py-4 px-6 md:px-8 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-2 ${
              activeTab === 'charger'
                ? 'bg-white text-primary-700 shadow-xl'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <Zap className="w-5 h-5" />
            充电桩
          </button>
          <button
            onClick={() => setActiveTab('fuel')}
            className={`flex-1 md:flex-none py-3 md:py-4 px-6 md:px-8 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-2 ${
              activeTab === 'fuel'
                ? 'bg-white text-primary-700 shadow-xl'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <Fuel className="w-5 h-5" />
            油品价格
          </button>
        </div>

        {activeTab === 'charger' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <StatCard
                title="充电桩总数"
                value={chargerStats?.total || 0}
                icon={<Zap className="w-6 h-6" />}
                color="primary"
              />
              <StatCard
                title="空闲"
                value={chargerStats?.available || 0}
                icon={<CheckCircle className="w-6 h-6" />}
                color="success"
              />
              <StatCard
                title="充电中"
                value={chargerStats?.charging || 0}
                icon={<Play className="w-6 h-6" />}
                color="accent"
              />
              <StatCard
                title="已预约"
                value={chargerStats?.reserved || 0}
                icon={<Calendar className="w-6 h-6" />}
                color="warning"
              />
              <StatCard
                title="故障"
                value={chargerStats?.fault || 0}
                icon={<AlertCircle className="w-6 h-6" />}
                color="danger"
              />
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-2">
              <div className="flex items-center justify-between px-4 py-2">
                <h2 className="text-xl font-bold text-white">充电桩状态</h2>
                <span className="text-primary-200 text-sm">共 {chargers.length} 个充电桩</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-2">
                {chargers.map((charger) => (
                  <ChargerCard key={charger.id} charger={charger} />
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'fuel' && (
          <div className="space-y-6">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-2">
              <div className="flex items-center justify-between px-4 py-3">
                <h2 className="text-xl font-bold text-white">今日油价</h2>
                <span className="text-primary-200 text-sm flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  更新于 {new Date(fuelUpdateTime).toLocaleTimeString('zh-CN')}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-2">
                {fuelPrices.map((fuel) => (
                  <FuelCard key={fuel.id} fuel={fuel} />
                ))}
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">油价走势对比</h2>
              <div className="bg-white rounded-xl p-6 h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={generatePriceTrendData(7.58)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 12 }}
                      stroke="#9CA3AF"
                    />
                    <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'white',
                        border: 'none',
                        borderRadius: '12px',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                      }}
                    />
                    <Legend />
                    {fuelPrices.map((fuel, index) => {
                      const colors = ['#285CD0', '#00E1B2', '#F59E0B', '#EF4444', '#8B5CF6'];
                      const trendData = generatePriceTrendData(fuel.price);
                      return (
                        <Line
                          key={fuel.id}
                          type="monotone"
                          dataKey={(d) => {
                            const idx = trendData.findIndex(t => t.date === d.date);
                            return idx >= 0 ? trendData[idx].price : null;
                          }}
                          stroke={colors[index % colors.length]}
                          strokeWidth={2}
                          dot={false}
                          name={fuel.fuelType}
                        />
                      );
                    })}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Energy;
