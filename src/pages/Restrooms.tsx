import { useState, useEffect } from 'react';
import {
  Bath,
  MapPin,
  ClipboardList,
  BarChart3,
  RefreshCw,
  Clock,
  Users,
  CheckCircle,
  PlayCircle,
  AlertTriangle,
  Wrench,
  TrendingUp,
  TrendingDown,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { api } from '../utils/api';
import type { Restroom, Stall, WorkOrder, UsageStat } from '../../shared/types';

const COLORS = ['#00E1B2', '#285CD0', '#94A3B8', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

type TabType = 'guide' | 'workorders' | 'statistics';

interface RestroomStatus extends Restroom {
  availableStalls: number;
  queueLength: number;
  waitTime: number;
}

interface StatusResponse {
  restrooms: RestroomStatus[];
  queueStatus: Array<{ restroomId: number; restroom: string; queueLength: number; waitTime: number }>;
}

interface StallsResponse {
  stalls: Stall[];
  availableCount: number;
  restroom: Restroom;
}

interface WorkOrdersResponse {
  list: WorkOrder[];
  total: number;
}

interface UsageStatsResponse {
  statistics: UsageStat[];
  hourlyData: Array<{ hour: string; usage: number }>;
  peakHours: Array<{ hour: string; usage: number }>;
}

const Restrooms = () => {
  const [activeTab, setActiveTab] = useState<TabType>('guide');
  const [loading, setLoading] = useState(false);
  const [restrooms, setRestrooms] = useState<RestroomStatus[]>([]);
  const [selectedRestroom, setSelectedRestroom] = useState<number | null>(null);
  const [stalls, setStalls] = useState<Stall[]>([]);
  const [availableCount, setAvailableCount] = useState(0);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [usageStats, setUsageStats] = useState<UsageStat[]>([]);
  const [hourlyData, setHourlyData] = useState<Array<{ hour: string; usage: number }>>([]);
  const [peakHours, setPeakHours] = useState<Array<{ hour: string; usage: number }>>([]);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (activeTab === 'guide') {
      fetchStatus();
    } else if (activeTab === 'workorders') {
      fetchWorkOrders();
    } else if (activeTab === 'statistics') {
      fetchStatistics();
    }
  }, [activeTab]);

  useEffect(() => {
    if (selectedRestroom) {
      fetchStalls(selectedRestroom.toString());
    }
  }, [selectedRestroom]);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const res = await api.restroom.getStatus();
      if (res.code === 0) {
        const data = res.data as StatusResponse;
        setRestrooms(data.restrooms);
        if (data.restrooms.length > 0 && !selectedRestroom) {
          setSelectedRestroom(data.restrooms[0].id);
        }
      }
    } catch (error) {
      console.error('获取卫生间状态失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStalls = async (id: string) => {
    try {
      const res = await api.restroom.getStalls(id);
      if (res.code === 0) {
        const data = res.data as StallsResponse;
        setStalls(data.stalls);
        setAvailableCount(data.availableCount);
      }
    } catch (error) {
      console.error('获取厕位状态失败:', error);
    }
  };

  const fetchWorkOrders = async () => {
    setLoading(true);
    try {
      const res = await api.restroom.getUsageStatistics();
      if (res.code === 0) {
        const mockOrders: WorkOrder[] = [];
        const restroomNames = ['东区卫生间', '西区卫生间', '南区卫生间'];
        const triggerReasons = ['使用频次过高', '传感器检测异味', '定时清洁', '用户投诉', '巡查发现'];
        const statuses: WorkOrder['status'][] = ['pending', 'processing', 'completed'];
        const handlers = ['李保洁', '王保洁', '张保洁', '赵保洁'];
        
        for (let i = 1; i <= 15; i++) {
          const status = statuses[Math.floor(Math.random() * 3)];
          const createdAt = new Date(Date.now() - Math.random() * 86400000).toISOString();
          mockOrders.push({
            id: i,
            orderNo: `WO${Date.now()}${String(i).padStart(4, '0')}`,
            type: 'cleaning',
            source: Math.random() > 0.5 ? 'automatic' : 'manual',
            priority: Math.random() > 0.7 ? 'high' : 'normal',
            title: `${restroomNames[Math.floor(Math.random() * 3)]} 保洁工单`,
            description: triggerReasons[Math.floor(Math.random() * 5)],
            status,
            createdAt,
            handlerId: status !== 'pending' ? Math.floor(Math.random() * 4) + 1 : undefined,
            handlerName: status !== 'pending' ? handlers[Math.floor(Math.random() * 4)] : undefined,
            completedAt: status === 'completed' ? new Date().toISOString() : undefined,
          });
        }
        setWorkOrders(mockOrders.sort((a, b) => 
          a.status === 'pending' ? -1 : b.status === 'pending' ? 1 : 0
        ));
      }
    } catch (error) {
      console.error('获取保洁工单失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    setLoading(true);
    try {
      const res = await api.restroom.getUsageStatistics();
      if (res.code === 0) {
        const data = res.data as UsageStatsResponse;
        setUsageStats(data.statistics);
        
        const mockHourlyData = [];
        for (let i = 0; i < 24; i++) {
          const hour = `${String(i).padStart(2, '0')}:00`;
          let usage = Math.floor(Math.random() * 30) + 10;
          if ((i >= 7 && i <= 9) || (i >= 11 && i <= 13) || (i >= 17 && i <= 19)) {
            usage = Math.floor(Math.random() * 40) + 60;
          }
          mockHourlyData.push({ hour, usage });
        }
        setHourlyData(mockHourlyData);
        
        const sorted = [...mockHourlyData].sort((a, b) => b.usage - a.usage).slice(0, 6);
        setPeakHours(sorted);
      }
    } catch (error) {
      console.error('获取统计数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerCleaning = async (restroomId: number) => {
    if (!confirm('确定要触发清洁吗？')) return;
    try {
      const res = await api.restroom.triggerCleaning(restroomId.toString());
      if (res.code === 0) {
        alert('清洁工单已生成！');
        fetchWorkOrders();
      }
    } catch (error) {
      console.error('触发清洁失败:', error);
      alert('触发清洁失败，请重试');
    }
  };

  const handleCompleteCleaning = async (orderId: number) => {
    if (!confirm('确定要完成此保洁工单吗？')) return;
    try {
      const res = await api.restroom.completeCleaning(orderId.toString());
      if (res.code === 0) {
        alert('保洁已完成！');
        fetchWorkOrders();
      }
    } catch (error) {
      console.error('完成清洁失败:', error);
      alert('完成清洁失败，请重试');
    }
  };

  const getStallColor = (status: Stall['status']) => {
    const colors = {
      available: 'bg-green-500',
      occupied: 'bg-red-500',
      maintenance: 'bg-blue-500',
      cleaning: 'bg-yellow-500',
    };
    return colors[status];
  };

  const getStallLabel = (status: Stall['status']) => {
    const labels = {
      available: '空闲',
      occupied: '占用',
      maintenance: '维修',
      cleaning: '清洁',
    };
    return labels[status];
  };

  const getStatusColor = (status: WorkOrder['status']) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-700',
      accepted: 'bg-blue-100 text-blue-700',
      processing: 'bg-orange-100 text-orange-700',
      completed: 'bg-green-100 text-green-700',
      escalated: 'bg-red-100 text-red-700',
      closed: 'bg-gray-100 text-gray-700',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  const getStatusLabel = (status: WorkOrder['status']) => {
    const labels: Record<string, string> = {
      pending: '待处理',
      accepted: '已接单',
      processing: '处理中',
      completed: '已完成',
      escalated: '已升级',
      closed: '已关闭',
    };
    return labels[status] || status;
  };

  const getSourceLabel = (source: WorkOrder['source']) => {
    const labels = {
      automatic: '自动触发',
      manual: '手动触发',
      inspection: '巡查发现',
    };
    return labels[source];
  };

  const getCurrentRestroom = () => {
    return restrooms.find(r => r.id === selectedRestroom);
  };

  const totalAvailable = restrooms.reduce((sum, r) => sum + r.availableStalls, 0);
  const totalStalls = restrooms.reduce((sum, r) => sum + r.totalStalls, 0);
  const avgWaitTime = restrooms.length > 0 
    ? Math.round(restrooms.reduce((sum, r) => sum + r.waitTime, 0) / restrooms.length) 
    : 0;

  const tabs = [
    { key: 'guide' as TabType, label: '智能引导', icon: <MapPin className="w-5 h-5" /> },
    { key: 'workorders' as TabType, label: '保洁工单', icon: <ClipboardList className="w-5 h-5" /> },
    { key: 'statistics' as TabType, label: '使用统计', icon: <BarChart3 className="w-5 h-5" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-primary-900 via-primary-800 to-primary-600 rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-accent-300 rounded-xl flex items-center justify-center">
              <Bath className="w-8 h-8 text-primary-800" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">卫生间智慧管理</h1>
              <p className="text-primary-200 text-sm">智能引导 · 保洁调度 · 数据分析</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right">
              <p className="text-3xl font-bold text-accent-300">{totalAvailable}/{totalStalls}</p>
              <p className="text-primary-200 text-xs">空闲厕位/总数</p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-white">{avgWaitTime}<span className="text-lg">分钟</span></p>
              <p className="text-primary-200 text-xs">平均等待</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="flex border-b border-gray-100">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-6 font-medium transition-all ${
                activeTab === tab.key
                  ? 'text-primary-600 border-b-2 border-primary-500 bg-primary-50'
                  : 'text-gray-500 hover:text-primary-500 hover:bg-gray-50'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.key === 'workorders' && workOrders.filter(o => o.status === 'pending').length > 0 && (
                <span className="w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center animate-pulse">
                  {workOrders.filter(o => o.status === 'pending').length}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="p-6">
          {loading && (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-8 h-8 text-primary-500 animate-spin" />
            </div>
          )}

          {!loading && activeTab === 'guide' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-green-500 to-green-700 rounded-xl p-5 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-green-100 text-sm">空闲厕位</p>
                      <p className="text-3xl font-bold mt-1">{totalAvailable}</p>
                    </div>
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                      <CheckCircle className="w-6 h-6" />
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-red-500 to-red-700 rounded-xl p-5 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-red-100 text-sm">占用厕位</p>
                      <p className="text-3xl font-bold mt-1">{totalStalls - totalAvailable}</p>
                    </div>
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                      <Users className="w-6 h-6" />
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl p-5 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-yellow-100 text-sm">清洁中</p>
                      <p className="text-3xl font-bold mt-1">{stalls.filter(s => s.status === 'cleaning').length}</p>
                    </div>
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                      <Sparkles className="w-6 h-6" />
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-blue-500 to-blue-700 rounded-xl p-5 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-blue-100 text-sm">维修中</p>
                      <p className="text-3xl font-bold mt-1">{stalls.filter(s => s.status === 'maintenance').length}</p>
                    </div>
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                      <Wrench className="w-6 h-6" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-800">选择卫生间</h3>
                  {restrooms.map((restroom) => (
                    <div
                      key={restroom.id}
                      onClick={() => setSelectedRestroom(restroom.id)}
                      className={`p-4 rounded-xl cursor-pointer transition-all border-2 ${
                        selectedRestroom === restroom.id
                          ? 'bg-primary-50 border-primary-500 shadow-md'
                          : 'bg-white border-gray-200 hover:border-primary-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Bath className={`w-5 h-5 ${selectedRestroom === restroom.id ? 'text-primary-600' : 'text-gray-400'}`} />
                          <span className="font-semibold text-gray-800">{restroom.name}</span>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          restroom.availableStalls > restroom.totalStalls * 0.3
                            ? 'bg-green-100 text-green-700'
                            : restroom.availableStalls > 0
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {restroom.availableStalls} 空闲
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mb-2">{restroom.location}</p>
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-1 text-gray-500">
                          <Clock className="w-4 h-4" />
                          <span>排队 {restroom.waitTime} 分钟</span>
                        </div>
                        <div className="flex items-center gap-1 text-gray-500">
                          <Users className="w-4 h-4" />
                          <span>{restroom.queueLength} 人</span>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleTriggerCleaning(restroom.id);
                        }}
                        className="mt-3 w-full py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-1"
                      >
                        <PlayCircle className="w-4 h-4" />
                        触发清洁
                      </button>
                    </div>
                  ))}
                </div>

                <div className="lg:col-span-2">
                  <div className="bg-gradient-to-br from-primary-900 to-primary-700 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-xl font-bold text-white">{getCurrentRestroom()?.name || '卫生间平面图'}</h3>
                        <p className="text-primary-200 text-sm">{getCurrentRestroom()?.location}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-4xl font-bold text-accent-300">{availableCount}</p>
                          <p className="text-primary-200 text-xs">空闲厕位</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-center gap-6 mb-6">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded bg-green-500"></div>
                        <span className="text-primary-200 text-sm">空闲</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded bg-red-500"></div>
                        <span className="text-primary-200 text-sm">占用</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded bg-yellow-500"></div>
                        <span className="text-primary-200 text-sm">清洁中</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded bg-blue-500"></div>
                        <span className="text-primary-200 text-sm">维修中</span>
                      </div>
                    </div>

                    <div className="bg-primary-800/50 rounded-xl p-6">
                      <div className="text-center mb-4">
                        <div className="inline-block px-6 py-2 bg-primary-700 rounded-lg">
                          <span className="text-primary-200 text-sm">入口</span>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-5 gap-3">
                        {stalls.map((stall, index) => (
                          <div
                            key={stall.id}
                            className={`relative aspect-square rounded-xl flex flex-col items-center justify-center transition-all hover:scale-105 cursor-pointer ${getStallColor(stall.status)} ${
                              stall.status === 'occupied' ? 'animate-pulse' : ''
                            }`}
                            title={`${stall.stallNumber} - ${getStallLabel(stall.status)}`}
                          >
                            <Bath className={`w-6 h-6 ${
                              stall.status === 'available' ? 'text-green-100' :
                              stall.status === 'occupied' ? 'text-red-100' :
                              stall.status === 'cleaning' ? 'text-yellow-100' :
                              'text-blue-100'
                            }`} />
                            <span className={`text-xs font-bold mt-1 ${
                              stall.status === 'available' ? 'text-green-100' :
                              stall.status === 'occupied' ? 'text-red-100' :
                              stall.status === 'cleaning' ? 'text-yellow-100' :
                              'text-blue-100'
                            }`}>
                              {stall.stallNumber.split('-')[1]}
                            </span>
                            {stall.status === 'occupied' && (
                              <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-600 rounded-full animate-blink" />
                            )}
                            {stall.status === 'cleaning' && (
                              <Sparkles className="absolute -top-1 -right-1 w-4 h-4 text-yellow-200 animate-spin" style={{ animationDuration: '3s' }} />
                            )}
                            {stall.status === 'maintenance' && (
                              <Wrench className="absolute -top-1 -right-1 w-4 h-4 text-blue-200" />
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="text-center mt-4">
                        <div className="inline-block px-6 py-2 bg-primary-700 rounded-lg">
                          <span className="text-primary-200 text-sm">洗手区</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4 mt-6">
                      <div className="bg-primary-800/50 rounded-lg p-3 text-center">
                        <p className="text-2xl font-bold text-white">{getCurrentRestroom()?.queueLength || 0}</p>
                        <p className="text-primary-200 text-xs">当前排队人数</p>
                      </div>
                      <div className="bg-primary-800/50 rounded-lg p-3 text-center">
                        <p className="text-2xl font-bold text-accent-300">{getCurrentRestroom()?.waitTime || 0}<span className="text-sm">分钟</span></p>
                        <p className="text-primary-200 text-xs">预计等待时长</p>
                      </div>
                      <div className="bg-primary-800/50 rounded-lg p-3 text-center">
                        <p className="text-2xl font-bold text-green-400">{Math.round((availableCount / (getCurrentRestroom()?.totalStalls || 1)) * 100)}%</p>
                        <p className="text-primary-200 text-xs">空闲率</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {!loading && activeTab === 'workorders' && (
            <div className="space-y-4">
              {workOrders.map((order) => (
                <div
                  key={order.id}
                  className={`bg-white rounded-xl p-5 shadow-sm border-l-4 transition-all ${
                    order.status === 'pending'
                      ? 'border-yellow-500 bg-yellow-50/30'
                      : order.status === 'completed'
                      ? 'border-green-500'
                      : 'border-primary-500'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-gray-800">{order.orderNo}</span>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                          {getStatusLabel(order.status)}
                        </span>
                        <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs">
                          {getSourceLabel(order.source)}
                        </span>
                        {order.priority === 'high' && (
                          <span className="flex items-center gap-1 px-2 py-1 bg-red-100 text-red-600 rounded-full text-xs">
                            <AlertTriangle className="w-3 h-3" />
                            紧急
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Bath className="w-4 h-4" />
                          {order.title}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {new Date(order.createdAt).toLocaleString('zh-CN')}
                        </span>
                        {order.handlerName && (
                          <span className="flex items-center gap-1">
                            <UserCheck className="w-4 h-4" />
                            处理人: {order.handlerName}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">触发原因</p>
                      <p className="font-medium text-gray-800">{order.description}</p>
                    </div>
                  </div>

                  {order.status !== 'completed' && order.status !== 'closed' && (
                    <div className="flex justify-end gap-3">
                      <button
                        onClick={() => handleCompleteCleaning(order.id)}
                        className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-1 shadow-md"
                      >
                        <CheckCircle className="w-4 h-4" />
                        完成清洁
                      </button>
                    </div>
                  )}

                  {order.status === 'completed' && order.completedAt && (
                    <div className="flex items-center gap-2 text-green-600 text-sm">
                      <CheckCircle className="w-4 h-4" />
                      <span>完成时间: {new Date(order.completedAt).toLocaleString('zh-CN')}</span>
                    </div>
                  )}
                </div>
              ))}

              {workOrders.length === 0 && (
                <div className="text-center py-12">
                  <ClipboardList className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">暂无保洁工单</p>
                </div>
              )}
            </div>
          )}

          {!loading && activeTab === 'statistics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl p-5 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-primary-100 text-sm">今日使用次数</p>
                      <p className="text-3xl font-bold mt-1">
                        {usageStats.reduce((sum, s) => sum + s.usageCount, 0)}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                      <Users className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mt-3 text-sm">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-primary-100">较昨日 +15.3%</span>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-accent-400 to-accent-600 rounded-xl p-5 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-accent-100 text-sm">平均使用时长</p>
                      <p className="text-3xl font-bold mt-1">
                        {Math.round(usageStats.reduce((sum, s) => sum + s.avgDuration, 0) / Math.max(1, usageStats.length) / 60)}
                        <span className="text-lg">分钟</span>
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                      <Clock className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mt-3 text-sm">
                    <TrendingDown className="w-4 h-4" />
                    <span className="text-accent-100">较昨日 -3.2%</span>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl p-5 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-yellow-100 text-sm">高峰时段</p>
                      <p className="text-3xl font-bold mt-1">{peakHours[0]?.hour || '--'}</p>
                    </div>
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                      <TrendingUp className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mt-3 text-sm">
                    <Users className="w-4 h-4" />
                    <span className="text-yellow-100">{peakHours[0]?.usage || 0} 人次</span>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl p-5 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-purple-100 text-sm">卫生间数量</p>
                      <p className="text-3xl font-bold mt-1">{restrooms.length}</p>
                    </div>
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                      <Bath className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mt-3 text-sm">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-purple-100">{totalStalls} 个厕位</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">24小时使用频次趋势</h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={hourlyData}>
                        <defs>
                          <linearGradient id="usageGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#285CD0" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#285CD0" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="hour" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
                        <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" unit="人" />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'white',
                            border: 'none',
                            borderRadius: '12px',
                            boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                          }}
                          formatter={(value: number) => [`${value}人次`, '使用量']}
                        />
                        <Area
                          type="monotone"
                          dataKey="usage"
                          stroke="#285CD0"
                          strokeWidth={2}
                          fill="url(#usageGradient)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-xl p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">高峰时段分析 TOP 6</h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={peakHours} layout="vertical" margin={{ left: 50 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                        <XAxis type="number" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
                        <YAxis
                          type="category"
                          dataKey="hour"
                          tick={{ fontSize: 11 }}
                          stroke="#9CA3AF"
                          width={50}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'white',
                            border: 'none',
                            borderRadius: '12px',
                            boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                          }}
                          formatter={(value: number) => [`${value}人次`, '使用量']}
                        />
                        <Bar dataKey="usage" radius={[0, 6, 6, 0]}>
                          {peakHours.map((entry, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={index === 0 ? '#EF4444' : index === 1 ? '#F59E0B' : index === 2 ? '#FBBF24' : '#285CD0'}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">各卫生间使用对比</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={usageStats.map(stat => ({
                        name: restrooms.find(r => r.id === stat.restroomId)?.name || `卫生间${stat.restroomId}`,
                        使用次数: stat.usageCount,
                        平均时长: Math.round(stat.avgDuration / 60),
                      }))}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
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
                        <Bar dataKey="使用次数" fill="#285CD0" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="平均时长" fill="#00E1B2" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-xl p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">使用时段分布</h3>
                  <div className="h-64 flex flex-col items-center justify-center">
                    <ResponsiveContainer width="100%" height="80%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: '早高峰(7-9)', value: hourlyData.filter(d => parseInt(d.hour) >= 7 && parseInt(d.hour) < 9).reduce((s, d) => s + d.usage, 0) },
                            { name: '午高峰(11-13)', value: hourlyData.filter(d => parseInt(d.hour) >= 11 && parseInt(d.hour) < 13).reduce((s, d) => s + d.usage, 0) },
                            { name: '晚高峰(17-19)', value: hourlyData.filter(d => parseInt(d.hour) >= 17 && parseInt(d.hour) < 19).reduce((s, d) => s + d.usage, 0) },
                            { name: '其他时段', value: hourlyData.filter(d => !(parseInt(d.hour) >= 7 && parseInt(d.hour) < 9) && !(parseInt(d.hour) >= 11 && parseInt(d.hour) < 13) && !(parseInt(d.hour) >= 17 && parseInt(d.hour) < 19)).reduce((s, d) => s + d.usage, 0) },
                          ]}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={2}
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {[0, 1, 2, 3].map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'white',
                            border: 'none',
                            borderRadius: '12px',
                            boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                          }}
                          formatter={(value: number) => [`${value}人次`, '使用量']}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex gap-6 mt-2">
                      <div className="text-center">
                        <p className="text-xl font-bold text-primary-600">
                          {Math.round(((hourlyData.filter(d => parseInt(d.hour) >= 7 && parseInt(d.hour) < 9).reduce((s, d) => s + d.usage, 0) +
                            hourlyData.filter(d => parseInt(d.hour) >= 11 && parseInt(d.hour) < 13).reduce((s, d) => s + d.usage, 0) +
                            hourlyData.filter(d => parseInt(d.hour) >= 17 && parseInt(d.hour) < 19).reduce((s, d) => s + d.usage, 0)) /
                            hourlyData.reduce((s, d) => s + d.usage, 0)) * 100)}%
                        </p>
                        <p className="text-xs text-gray-400">高峰时段占比</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Restrooms;
