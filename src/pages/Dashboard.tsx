import { useEffect, useState } from 'react';
import { useDashboardStore } from '../store/dashboardStore';
import {
  Car,
  Users,
  Zap,
  Coffee,
  Bath,
  TrendingUp,
  Clock,
  Wifi,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

const COLORS = ['#00E1B2', '#285CD0', '#94A3B8', '#F59E0B', '#EF4444'];

const Dashboard = () => {
  const { data, isConnected, lastUpdate, connect, disconnect } = useDashboardStore();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const ws = connect();

    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => {
      clearInterval(timer);
      disconnect();
    };
  }, [connect, disconnect]);

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const StatCard = ({
    title,
    value,
    icon,
    unit,
    trend,
    color = 'primary',
  }: {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    unit?: string;
    trend?: { value: number; isUp: boolean };
    color?: 'primary' | 'accent' | 'warning' | 'danger';
  }) => {
    const colorClasses = {
      primary: 'bg-primary-100 text-primary-600',
      accent: 'bg-accent-100 text-accent-500',
      warning: 'bg-yellow-100 text-yellow-600',
      danger: 'bg-red-100 text-red-600',
    };

    return (
      <div className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-gray-500 text-sm mb-1">{title}</p>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-gray-800">{value}</span>
              {unit && <span className="text-gray-400 text-sm">{unit}</span>}
            </div>
            {trend && (
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp
                  className={`w-4 h-4 ${trend.isUp ? 'text-green-500' : 'text-red-500 rotate-180'}`}
                />
                <span
                  className={`text-xs ${trend.isUp ? 'text-green-500' : 'text-red-500'}`}
                >
                  {trend.isUp ? '+' : ''}{trend.value}%
                </span>
                <span className="text-gray-400 text-xs">较昨日</span>
              </div>
            )}
          </div>
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClasses[color]}`}>
            {icon}
          </div>
        </div>
      </div>
    );
  };

  const HeatmapChart = () => {
    if (!data?.heatmapData) return null;

    const maxValue = Math.max(...data.heatmapData.map((c) => c.value));

    return (
      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800">客流热力图</h3>
          <span className="text-xs text-gray-400">实时更新</span>
        </div>
        <div className="grid grid-cols-8 gap-1">
          {data.heatmapData.map((cell, idx) => {
            const intensity = cell.value / maxValue;
            const r = Math.floor(10 + intensity * 42);
            const g = Math.floor(225 - intensity * 200);
            const b = Math.floor(178 - intensity * 120);
            return (
              <div
                key={idx}
                className="aspect-square rounded-sm transition-all duration-500"
                style={{
                  backgroundColor: `rgba(${r}, ${g}, ${b}, ${0.3 + intensity * 0.7})`,
                }}
                title={`${cell.areaName}: ${cell.value}人`}
              />
            );
          })}
        </div>
        <div className="flex items-center justify-between mt-4 text-xs text-gray-400">
          <span>低密度</span>
          <div className="flex gap-1">
            <div className="w-4 h-2 rounded-sm" style={{ backgroundColor: 'rgba(10, 225, 178, 0.3)' }} />
            <div className="w-4 h-2 rounded-sm" style={{ backgroundColor: 'rgba(52, 137, 109, 0.6)' }} />
            <div className="w-4 h-2 rounded-sm" style={{ backgroundColor: 'rgba(10, 36, 99, 0.9)' }} />
          </div>
          <span>高密度</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            {isConnected ? (
              <>
                <Wifi className="w-5 h-5 text-green-500 animate-pulse" />
                <span className="text-sm text-green-600 font-medium">实时连接中</span>
              </>
            ) : (
              <>
                <WifiOff className="w-5 h-5 text-red-500" />
                <span className="text-sm text-red-600 font-medium">连接断开</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-gray-400 animate-spin" style={{ animationDuration: '2s' }} />
            <span className="text-sm text-gray-500">数据每5秒刷新</span>
          </div>
          {lastUpdate && (
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-500">
                最后更新: {formatTime(lastUpdate)}
              </span>
            </div>
          )}
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-primary-600">
            {now.toLocaleTimeString('zh-CN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </p>
          <p className="text-xs text-gray-400">
            {now.toLocaleDateString('zh-CN', {
              year: 'numeric',
              month: '2-digit',
              day: '2-digit',
            })}
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <StatCard
          title="今日客流"
          value={data?.heatmapData?.reduce((sum, c) => sum + c.value, 0) || 0}
          icon={<Users className="w-6 h-6" />}
          unit="人次"
          trend={{ value: 12.5, isUp: true }}
          color="primary"
        />
        <StatCard
          title="今日车流"
          value={data?.trafficFlow?.current || 0}
          icon={<Car className="w-6 h-6" />}
          unit="辆"
          trend={{ value: 8.3, isUp: true }}
          color="accent"
        />
        <StatCard
          title="充电桩利用率"
          value={data?.chargerUtilization?.rate?.toFixed(1) || '0'}
          icon={<Zap className="w-6 h-6" />}
          unit="%"
          trend={{ value: 5.2, isUp: true }}
          color="warning"
        />
        <StatCard
          title="餐饮营收"
          value={(data?.revenueRanking?.reduce((sum, r) => sum + r.revenue, 0) || 0).toLocaleString()}
          icon={<Coffee className="w-6 h-6" />}
          unit="元"
          trend={{ value: 15.8, isUp: true }}
          color="primary"
        />
        <StatCard
          title="空闲厕位"
          value={data?.restroomQueue?.available || 0}
          icon={<Bath className="w-6 h-6" />}
          unit="个"
          color="accent"
        />
        <StatCard
          title="排队时长"
          value={data?.restroomQueue?.waitTime || 0}
          icon={<Clock className="w-6 h-6" />}
          unit="分钟"
          trend={{ value: 3.1, isUp: false }}
          color="danger"
        />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-12 gap-6">
        {/* Heatmap */}
        <div className="col-span-12 lg:col-span-5">
          <HeatmapChart />
        </div>

        {/* Traffic Flow */}
        <div className="col-span-12 lg:col-span-7 bg-white rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">车流密度趋势</h3>
            <span className="text-xs px-2 py-1 bg-primary-100 text-primary-600 rounded-full">
              24小时
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.trafficFlow?.hourly || []}>
                <defs>
                  <linearGradient id="trafficGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00E1B2" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00E1B2" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="hour" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#00E1B2"
                  strokeWidth={2}
                  fill="url(#trafficGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue Ranking */}
        <div className="col-span-12 lg:col-span-4 bg-white rounded-2xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">商铺营收排行</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data?.revenueRanking || []}
                layout="vertical"
                margin={{ left: 80 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
                <YAxis
                  type="category"
                  dataKey="storeName"
                  tick={{ fontSize: 11 }}
                  stroke="#9CA3AF"
                  width={80}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                  }}
                  formatter={(value: number) => [`¥${value.toLocaleString()}`, '营收']}
                />
                <Bar dataKey="revenue" radius={[0, 6, 6, 0]}>
                  {(data?.revenueRanking || []).map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={index === 0 ? '#00E1B2' : index === 1 ? '#285CD0' : '#94A3B8'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Charger Utilization */}
        <div className="col-span-12 lg:col-span-4 bg-white rounded-2xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">充电桩利用率</h3>
          <div className="h-72 flex flex-col items-center justify-center">
            <ResponsiveContainer width="100%" height="70%">
              <PieChart>
                <Pie
                  data={[
                    { name: '充电中', value: data?.chargerUtilization?.charging || 0 },
                    { name: '空闲', value: data?.chargerUtilization?.available || 0 },
                    { name: '故障', value: data?.chargerUtilization?.fault || 0 },
                  ]}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={2}
                  dataKey="value"
                >
                  <Cell fill="#00E1B2" />
                  <Cell fill="#285CD0" />
                  <Cell fill="#EF4444" />
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex gap-6 mt-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-accent-400">
                  {data?.chargerUtilization?.charging || 0}
                </p>
                <p className="text-xs text-gray-400">充电中</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-primary-500">
                  {data?.chargerUtilization?.available || 0}
                </p>
                <p className="text-xs text-gray-400">空闲</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-red-500">
                  {data?.chargerUtilization?.fault || 0}
                </p>
                <p className="text-xs text-gray-400">故障</p>
              </div>
            </div>
          </div>
        </div>

        {/* Restroom Queue */}
        <div className="col-span-12 lg:col-span-4 bg-white rounded-2xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">卫生间排队时长</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.restroomQueue?.history || []}>
                <defs>
                  <linearGradient id="restroomGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#285CD0" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#285CD0" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="time" tick={{ fontSize: 10 }} stroke="#9CA3AF" />
                <YAxis tick={{ fontSize: 11 }} stroke="#9CA3AF" unit="分" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                  }}
                  formatter={(value: number) => [`${value}分钟`, '排队时长']}
                />
                <Area
                  type="monotone"
                  dataKey="waitTime"
                  stroke="#285CD0"
                  strokeWidth={2}
                  fill="url(#restroomGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
