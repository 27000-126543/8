import { useEffect, useState, useMemo } from 'react';
import {
  Users,
  Car,
  DollarSign,
  Clock,
  Zap,
  Bath,
  Filter,
  Calendar,
  Download,
  FileSpreadsheet,
  FileText,
  TrendingUp,
  TrendingDown,
  Store,
  PieChart,
  BarChart3,
  LineChart,
  Loader2,
  ChevronDown,
} from 'lucide-react';
import {
  LineChart as RechartsLineChart,
  Line,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';
import { api } from '../utils/api';
import type { OperationSummary, ChartData, OperationDetail } from '../../shared/types';

const COLORS = ['#00E1B2', '#285CD0', '#94A3B8', '#F59E0B', '#EF4444', '#8B5CF6'];

const BUSINESS_TYPES = [
  { value: 'all', label: '全部' },
  { value: 'catering', label: '餐饮' },
  { value: 'retail', label: '零售' },
  { value: 'energy', label: '能源' },
  { value: 'parking', label: '停车' },
];

const TIME_PERIODS = [
  { value: 'today', label: '今日' },
  { value: 'week', label: '本周' },
  { value: 'month', label: '本月' },
  { value: 'custom', label: '自定义' },
];

interface AnalyticsData {
  summary: OperationSummary & {
    totalPassengers: number;
    restroomUsageRate: number;
  };
  passengerTrafficTrend: Array<{ name: string; passengers: number; vehicles: number }>;
  businessRevenue: Array<{ name: string; value: number; category: string }>;
  hourlyDistribution: Array<{ name: string; passengers: number; vehicles: number }>;
  topStores: Array<{ rank: number; name: string; revenue: number; growth: number }>;
  details: OperationDetail[];
}

const Analytics = () => {
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [businessType, setBusinessType] = useState('all');
  const [timePeriod, setTimePeriod] = useState('month');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [data, setData] = useState<AnalyticsData | null>(null);

  const getDateRange = useMemo(() => {
    const now = new Date();
    let start = new Date();
    let end = new Date();

    switch (timePeriod) {
      case 'today':
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
        break;
      case 'week':
        start = new Date(now);
        start.setDate(now.getDate() - now.getDay());
        end = new Date(start);
        end.setDate(start.getDate() + 6);
        break;
      case 'month':
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        break;
      case 'custom':
        if (startDate && endDate) {
          start = new Date(startDate);
          end = new Date(endDate);
        }
        break;
    }

    return {
      start: start.toISOString().split('T')[0],
      end: end.toISOString().split('T')[0],
    };
  }, [timePeriod, startDate, endDate]);

  useEffect(() => {
    fetchData();
  }, [businessType, getDateRange]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {
        businessType,
        startDate: getDateRange.start,
        endDate: getDateRange.end,
      };

      const response = await api.analytics.getOperationData(params);
      if (response.code === 200) {
        const { summary, charts, details } = response.data as {
          summary: OperationSummary;
          charts: ChartData[];
          details: OperationDetail[];
        };

        const passengerTrafficTrend = details.slice(-14).map((d) => ({
          name: d.date.slice(5),
          passengers: Math.floor(d.vehicleCount * 2.5 + Math.random() * 500),
          vehicles: d.vehicleCount,
        }));

        const businessRevenue = [
          { name: '餐饮', value: Math.floor(Math.random() * 500000) + 200000, category: 'catering' },
          { name: '零售', value: Math.floor(Math.random() * 300000) + 100000, category: 'retail' },
          { name: '能源', value: Math.floor(Math.random() * 400000) + 150000, category: 'energy' },
          { name: '停车', value: Math.floor(Math.random() * 150000) + 50000, category: 'parking' },
        ];

        const hourlyDistribution = Array.from({ length: 24 }, (_, i) => ({
          name: `${String(i).padStart(2, '0')}:00`,
          passengers: Math.floor(Math.random() * 300) + 50,
          vehicles: Math.floor(Math.random() * 100) + 20,
        }));

        const topStores = [
          { rank: 1, name: '肯德基', revenue: 156800, growth: 12.5 },
          { rank: 2, name: '星巴克', revenue: 128500, growth: 8.3 },
          { rank: 3, name: '便利店', revenue: 98600, growth: 15.2 },
          { rank: 4, name: '中式快餐', revenue: 87200, growth: -2.1 },
          { rank: 5, name: '特色小吃', revenue: 65400, growth: 6.8 },
        ];

        setData({
          summary: {
            ...summary,
            totalPassengers: Math.floor(summary.totalVehicles * 2.5),
            restroomUsageRate: Math.floor(Math.random() * 30) + 60,
          },
          passengerTrafficTrend,
          businessRevenue,
          hourlyDistribution,
          topStores,
          details,
        });
      }
    } catch (error) {
      console.error('Failed to fetch analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format: 'xlsx' | 'pdf') => {
    setExporting(true);
    setShowExportMenu(false);
    try {
      const response = await api.analytics.exportData(format, {
        dateRange: [getDateRange.start, getDateRange.end],
        businessType,
        dataType: 'revenue',
      });
      if (response.code === 200 && (response.data as any).downloadUrl) {
        const link = document.createElement('a');
        link.href = (response.data as any).downloadUrl;
        link.download = `运营分析报告_${getDateRange.start}_${getDateRange.end}.${format}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setExporting(false);
    }
  };

  const handleGenerateMonthlyReport = async () => {
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    try {
      const response = await api.analytics.generateMonthlyReport(month);
      if (response.code === 200) {
        alert('月度报告生成成功！');
      }
    } catch (error) {
      console.error('Generate report failed:', error);
    }
  };

  const StatCard = ({
    title,
    value,
    unit,
    icon,
    trend,
    color,
  }: {
    title: string;
    value: string | number;
    unit?: string;
    icon: React.ReactNode;
    trend?: { value: number; isUp: boolean };
    color: string;
  }) => (
    <div className="bg-gradient-to-br from-dark-800 to-dark-900 rounded-2xl p-6 border border-primary-500/20 hover:border-primary-400/40 transition-all duration-300 hover:shadow-lg hover:shadow-primary-500/10">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-gray-400 text-sm mb-2">{title}</p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{value}</span>
            {unit && <span className="text-gray-500 text-sm">{unit}</span>}
          </div>
          {trend && (
            <div className="flex items-center gap-1 mt-3">
              {trend.isUp ? (
                <TrendingUp className="w-4 h-4 text-accent-300" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-400" />
              )}
              <span className={`text-sm font-medium ${trend.isUp ? 'text-accent-300' : 'text-red-400'}`}>
                {trend.isUp ? '+' : ''}{trend.value}%
              </span>
              <span className="text-gray-500 text-sm ml-1">较上期</span>
            </div>
          )}
        </div>
        <div
          className="w-14 h-14 rounded-xl flex items-center justify-center"
          style={{ background: `linear-gradient(135deg, ${color}20, ${color}40)` }}
        >
          <div style={{ color }}>{icon}</div>
        </div>
      </div>
    </div>
  );

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-dark-800 border border-primary-500/30 rounded-xl p-4 shadow-lg shadow-black/50">
          <p className="text-gray-300 text-sm mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {entry.value?.toLocaleString()}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-dark-900">
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">数据分析中心</h1>
            <p className="text-gray-400">多维度运营数据分析与可视化展示</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleGenerateMonthlyReport}
              className="px-4 py-2.5 bg-dark-800 hover:bg-dark-700 text-white rounded-xl border border-primary-500/30 transition-all flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              生成月度报告
            </button>
            <div className="relative">
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                disabled={exporting}
                className="px-4 py-2.5 bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-500 hover:to-primary-400 text-white rounded-xl transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {exporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                导出报告
                <ChevronDown className="w-4 h-4" />
              </button>
              {showExportMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-dark-800 border border-primary-500/30 rounded-xl shadow-xl overflow-hidden z-50">
                  <button
                    onClick={() => handleExport('xlsx')}
                    className="w-full px-4 py-3 text-left text-gray-300 hover:bg-dark-700 flex items-center gap-3 transition-colors"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-accent-300" />
                    导出 Excel
                  </button>
                  <button
                    onClick={() => handleExport('pdf')}
                    className="w-full px-4 py-3 text-left text-gray-300 hover:bg-dark-700 flex items-center gap-3 transition-colors"
                  >
                    <FileText className="w-4 h-4 text-primary-400" />
                    导出 PDF
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-dark-800/50 backdrop-blur rounded-2xl p-5 border border-primary-500/20">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-5 h-5 text-primary-400" />
            <span className="text-white font-medium">筛选条件</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-gray-400 text-sm mb-2">业态筛选</label>
              <select
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="w-full px-4 py-2.5 bg-dark-900 border border-primary-500/30 rounded-xl text-white focus:ring-2 focus:ring-primary-500 focus:border-primary-400 outline-none transition-all"
              >
                {BUSINESS_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-gray-400 text-sm mb-2">时段筛选</label>
              <div className="flex gap-1 bg-dark-900 rounded-xl p-1 border border-primary-500/30">
                {TIME_PERIODS.map((period) => (
                  <button
                    key={period.value}
                    onClick={() => setTimePeriod(period.value)}
                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                      timePeriod === period.value
                        ? 'bg-primary-600 text-white'
                        : 'text-gray-400 hover:text-white hover:bg-dark-700'
                    }`}
                  >
                    {period.label}
                  </button>
                ))}
              </div>
            </div>

            {timePeriod === 'custom' && (
              <>
                <div>
                  <label className="block text-gray-400 text-sm mb-2">开始日期</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-dark-900 border border-primary-500/30 rounded-xl text-white focus:ring-2 focus:ring-primary-500 focus:border-primary-400 outline-none transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-gray-400 text-sm mb-2">结束日期</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-dark-900 border border-primary-500/30 rounded-xl text-white focus:ring-2 focus:ring-primary-500 focus:border-primary-400 outline-none transition-all"
                    />
                  </div>
                </div>
              </>
            )}

            {timePeriod !== 'custom' && (
              <div className="lg:col-span-2 flex items-end">
                <div className="bg-dark-900/50 rounded-xl px-4 py-3 border border-primary-500/20">
                  <p className="text-gray-400 text-xs mb-1">当前选择范围</p>
                  <p className="text-white font-medium">
                    {getDateRange.start} ~ {getDateRange.end}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-96">
            <Loader2 className="w-12 h-12 text-primary-400 animate-spin" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              <StatCard
                title="总客流"
                value={data?.summary.totalPassengers?.toLocaleString() || 0}
                unit="人次"
                icon={<Users className="w-6 h-6" />}
                trend={{ value: 12.5, isUp: true }}
                color="#00E1B2"
              />
              <StatCard
                title="总车流"
                value={data?.summary.totalVehicles?.toLocaleString() || 0}
                unit="辆"
                icon={<Car className="w-6 h-6" />}
                trend={{ value: 8.3, isUp: true }}
                color="#285CD0"
              />
              <StatCard
                title="总营收"
                value={`¥${(data?.summary.totalRevenue || 0).toLocaleString()}`}
                icon={<DollarSign className="w-6 h-6" />}
                trend={{ value: 15.8, isUp: true }}
                color="#F59E0B"
              />
              <StatCard
                title="平均停留时长"
                value={data?.summary.avgStayTime || 0}
                unit="分钟"
                icon={<Clock className="w-6 h-6" />}
                trend={{ value: 3.2, isUp: true }}
                color="#8B5CF6"
              />
              <StatCard
                title="充电桩利用率"
                value={data?.summary.chargerUtilization || 0}
                unit="%"
                icon={<Zap className="w-6 h-6" />}
                trend={{ value: 5.7, isUp: true }}
                color="#00E1B2"
              />
              <StatCard
                title="卫生间使用率"
                value={data?.summary.restroomUsageRate || 0}
                unit="%"
                icon={<Bath className="w-6 h-6" />}
                trend={{ value: 2.1, isUp: false }}
                color="#EF4444"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-gradient-to-br from-dark-800 to-dark-900 rounded-2xl p-6 border border-primary-500/20">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary-500/20 flex items-center justify-center">
                      <LineChart className="w-5 h-5 text-primary-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">客流车流对比趋势</h3>
                      <p className="text-gray-500 text-sm">近14天数据</p>
                    </div>
                  </div>
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data?.passengerTrafficTrend || []}>
                      <defs>
                        <linearGradient id="passengerGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#00E1B2" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#00E1B2" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="vehicleGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#285CD0" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#285CD0" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#9CA3AF' }} stroke="#374151" />
                      <YAxis tick={{ fontSize: 12, fill: '#9CA3AF' }} stroke="#374151" />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend
                        wrapperStyle={{ paddingTop: '20px' }}
                        formatter={(value) => <span className="text-gray-400 text-sm">{value}</span>}
                      />
                      <Area
                        type="monotone"
                        dataKey="passengers"
                        name="客流"
                        stroke="#00E1B2"
                        strokeWidth={2}
                        fill="url(#passengerGradient)"
                      />
                      <Area
                        type="monotone"
                        dataKey="vehicles"
                        name="车流"
                        stroke="#285CD0"
                        strokeWidth={2}
                        fill="url(#vehicleGradient)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-gradient-to-br from-dark-800 to-dark-900 rounded-2xl p-6 border border-primary-500/20">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-accent-500/20 flex items-center justify-center">
                      <PieChart className="w-5 h-5 text-accent-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">业态营收占比</h3>
                      <p className="text-gray-500 text-sm">按业态分类统计</p>
                    </div>
                  </div>
                </div>
                <div className="h-72 flex items-center">
                  <div className="w-1/2 h-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPieChart>
                        <Pie
                          data={data?.businessRevenue || []}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {(data?.businessRevenue || []).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </RechartsPieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="w-1/2 space-y-3">
                    {(data?.businessRevenue || []).map((item, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: COLORS[index % COLORS.length] }}
                          />
                          <span className="text-gray-300 text-sm">{item.name}</span>
                        </div>
                        <span className="text-white font-medium text-sm">
                          ¥{item.value.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-dark-800 to-dark-900 rounded-2xl p-6 border border-primary-500/20">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-yellow-500/20 flex items-center justify-center">
                      <BarChart3 className="w-5 h-5 text-yellow-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">各时段客流分布</h3>
                      <p className="text-gray-500 text-sm">24小时时段统计</p>
                    </div>
                  </div>
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data?.hourlyDistribution || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 10, fill: '#9CA3AF' }}
                        stroke="#374151"
                        interval={2}
                      />
                      <YAxis tick={{ fontSize: 12, fill: '#9CA3AF' }} stroke="#374151" />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend
                        wrapperStyle={{ paddingTop: '20px' }}
                        formatter={(value) => <span className="text-gray-400 text-sm">{value}</span>}
                      />
                      <Bar
                        dataKey="passengers"
                        name="客流"
                        fill="#00E1B2"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="vehicles"
                        name="车流"
                        fill="#285CD0"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-gradient-to-br from-dark-800 to-dark-900 rounded-2xl p-6 border border-primary-500/20">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
                      <Store className="w-5 h-5 text-purple-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-white">热门商铺排行</h3>
                      <p className="text-gray-500 text-sm">按营收额排序</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  {(data?.topStores || []).map((store) => (
                    <div
                      key={store.rank}
                      className="flex items-center gap-4 p-3 bg-dark-900/50 rounded-xl hover:bg-dark-900 transition-colors"
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm ${
                          store.rank === 1
                            ? 'bg-yellow-500/20 text-yellow-400'
                            : store.rank === 2
                            ? 'bg-gray-400/20 text-gray-300'
                            : store.rank === 3
                            ? 'bg-amber-600/20 text-amber-500'
                            : 'bg-dark-700 text-gray-500'
                        }`}
                      >
                        {store.rank}
                      </div>
                      <div className="flex-1">
                        <p className="text-white font-medium">{store.name}</p>
                        <p className="text-gray-500 text-sm">
                          营收: ¥{store.revenue.toLocaleString()}
                        </p>
                      </div>
                      <div
                        className={`flex items-center gap-1 text-sm font-medium ${
                          store.growth >= 0 ? 'text-accent-300' : 'text-red-400'
                        }`}
                      >
                        {store.growth >= 0 ? (
                          <TrendingUp className="w-4 h-4" />
                        ) : (
                          <TrendingDown className="w-4 h-4" />
                        )}
                        {store.growth >= 0 ? '+' : ''}{store.growth}%
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Analytics;
