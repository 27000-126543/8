import { useState, useEffect } from 'react';
import {
  ClipboardList,
  Wrench,
  Cpu,
  QrCode,
  AlertTriangle,
  CheckCircle,
  Clock,
  MapPin,
  ArrowUpCircle,
  Check,
  X,
  RefreshCw,
  Camera,
  Lightbulb,
  Camera as CameraIcon,
  Flame,
  Filter,
  AlertCircle,
} from 'lucide-react';
import { api } from '../utils/api';
import type { InspectionTask, WorkOrder, Device } from '../../shared/types';

type TabType = 'tasks' | 'workorders' | 'devices';

const deviceTypeLabels: Record<string, string> = {
  lighting: '照明',
  monitoring: '监控',
  fire: '消防',
  other: '其他',
};

const deviceTypeIcons: Record<string, React.ReactNode> = {
  lighting: <Lightbulb className="w-4 h-4" />,
  monitoring: <CameraIcon className="w-4 h-4" />,
  fire: <Flame className="w-4 h-4" />,
  other: <Cpu className="w-4 h-4" />,
};

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  in_progress: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  abnormal: 'bg-red-100 text-red-700',
  accepted: 'bg-blue-100 text-blue-700',
  processing: 'bg-purple-100 text-purple-700',
  escalated: 'bg-orange-100 text-orange-700',
  closed: 'bg-gray-100 text-gray-700',
  normal: 'bg-green-100 text-green-700',
  fault: 'bg-red-100 text-red-700',
  maintenance: 'bg-yellow-100 text-yellow-700',
};

const statusLabels: Record<string, string> = {
  pending: '待处理',
  in_progress: '进行中',
  completed: '已完成',
  abnormal: '异常',
  accepted: '已接单',
  processing: '处理中',
  escalated: '已升级',
  closed: '已关闭',
  normal: '正常',
  fault: '故障',
  maintenance: '维护中',
};

const workOrderStatusLabels: Record<string, string> = {
  pending: '待处理',
  accepted: '处理中',
  processing: '处理中',
  completed: '已完成',
  escalated: '已升级',
  closed: '已关闭',
};

const priorityColors: Record<string, string> = {
  low: 'bg-gray-100 text-gray-600',
  normal: 'bg-blue-100 text-blue-600',
  high: 'bg-orange-100 text-orange-600',
  urgent: 'bg-red-100 text-red-600',
};

const priorityLabels: Record<string, string> = {
  low: '低',
  normal: '中',
  high: '高',
  urgent: '紧急',
};

const Inspection = () => {
  const [activeTab, setActiveTab] = useState<TabType>('tasks');
  const [tasks, setTasks] = useState<InspectionTask[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<InspectionTask | null>(null);
  const [qrCode, setQrCode] = useState('');
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportDescription, setReportDescription] = useState('');
  const [showProcessModal, setShowProcessModal] = useState(false);
  const [selectedWorkOrder, setSelectedWorkOrder] = useState<WorkOrder | null>(null);
  const [processNote, setProcessNote] = useState('');
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [escalateReason, setEscalateReason] = useState('');
  const [taskFilter, setTaskFilter] = useState<string>('all');
  const [workOrderFilter, setWorkOrderFilter] = useState<string>('all');
  const [deviceFilter, setDeviceFilter] = useState<string>('all');
  const [deviceTypeFilter, setDeviceTypeFilter] = useState<string>('all');
  const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'tasks') {
        const res = await api.inspection.getTasks();
        if (res.code === 0) {
          setTasks((res.data as any).list || []);
        }
      } else if (activeTab === 'workorders') {
        const res = await api.inspection.getWorkOrders();
        if (res.code === 0) {
          setWorkOrders((res.data as any).list || []);
        }
      } else if (activeTab === 'devices') {
        const res = await api.inspection.getDevices();
        if (res.code === 0) {
          setDevices((res.data as any).list || []);
        }
      }
    } catch (error) {
      showToastMessage('加载数据失败', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToastMessage = (message: string, type: 'success' | 'error') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleCheckin = async () => {
    if (!selectedTask || !qrCode) return;
    try {
      const res = await api.inspection.checkinTask(selectedTask.id.toString(), qrCode);
      if (res.code === 0) {
        showToastMessage('签到成功', 'success');
        setShowQrModal(false);
        setQrCode('');
        setSelectedTask(null);
        loadData();
      } else {
        showToastMessage(res.message || '签到失败', 'error');
      }
    } catch (error) {
      showToastMessage('签到失败', 'error');
    }
  };

  const handleReportAbnormality = async () => {
    if (!selectedTask || !reportDescription) return;
    try {
      const res = await api.inspection.reportAbnormality(selectedTask.id.toString(), reportDescription);
      if (res.code === 0) {
        showToastMessage('异常已上报，维修工单已生成', 'success');
        setShowReportModal(false);
        setReportDescription('');
        setSelectedTask(null);
        loadData();
      } else {
        showToastMessage(res.message || '上报失败', 'error');
      }
    } catch (error) {
      showToastMessage('上报失败', 'error');
    }
  };

  const handleProcessWorkOrder = async (action: string) => {
    if (!selectedWorkOrder) return;
    try {
      const res = await api.inspection.processWorkOrder(
        selectedWorkOrder.id.toString(),
        action,
        processNote
      );
      if (res.code === 0) {
        showToastMessage('工单处理成功', 'success');
        setShowProcessModal(false);
        setProcessNote('');
        setSelectedWorkOrder(null);
        loadData();
      } else {
        showToastMessage(res.message || '处理失败', 'error');
      }
    } catch (error) {
      showToastMessage('处理失败', 'error');
    }
  };

  const handleEscalateWorkOrder = async () => {
    if (!selectedWorkOrder || !escalateReason) return;
    try {
      const res = await api.inspection.escalateWorkOrder(
        selectedWorkOrder.id.toString(),
        escalateReason
      );
      if (res.code === 0) {
        showToastMessage('工单已升级至区域经理', 'success');
        setShowEscalateModal(false);
        setEscalateReason('');
        setSelectedWorkOrder(null);
        loadData();
      } else {
        showToastMessage(res.message || '升级失败', 'error');
      }
    } catch (error) {
      showToastMessage('升级失败', 'error');
    }
  };

  const isOverdue = (deadline?: string) => {
    if (!deadline) return false;
    return new Date(deadline).getTime() < Date.now();
  };

  const getRemainingTime = (deadline?: string) => {
    if (!deadline) return '--';
    const remaining = new Date(deadline).getTime() - Date.now();
    if (remaining <= 0) return '已超时';
    const hours = Math.floor(remaining / 3600000);
    const days = Math.floor(hours / 24);
    if (days > 0) return `${days}天${hours % 24}小时`;
    return `${hours}小时`;
  };

  const filteredTasks = tasks.filter(task => {
    if (taskFilter === 'all') return true;
    return task.status === taskFilter;
  });

  const filteredWorkOrders = workOrders.filter(order => {
    if (workOrderFilter === 'all') return true;
    return order.status === workOrderFilter;
  });

  const filteredDevices = devices.filter(device => {
    const statusMatch = deviceFilter === 'all' || device.status === deviceFilter;
    const typeMatch = deviceTypeFilter === 'all' || device.type === deviceTypeFilter;
    return statusMatch && typeMatch;
  });

  const checkItems = [
    '外观检查',
    '运行状态',
    '功能测试',
    '清洁维护',
    '安全检查',
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-primary-900 p-4 md:p-6">
      {toast?.show && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-xl shadow-lg flex items-center gap-2 animate-pulse ${
          toast.type === 'success' ? 'bg-green-500' : 'bg-red-500'
        } text-white`}>
          {toast.type === 'success' ? (
            <CheckCircle className="w-5 h-5" />
          ) : (
            <AlertCircle className="w-5 h-5" />
          )}
          {toast.message}
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        <div className="bg-primary-800/50 backdrop-blur-sm rounded-2xl p-6 mb-6 border border-primary-700/30">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-white mb-2">
                设备巡检管理
              </h1>
              <p className="text-primary-300 text-sm">
                智能巡检 · 高效运维 · 实时监控
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={loadData}
                className="flex items-center gap-2 px-4 py-2 bg-primary-700 hover:bg-primary-600 text-white rounded-xl transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                刷新数据
              </button>
            </div>
          </div>
        </div>

        <div className="bg-primary-800/30 backdrop-blur-sm rounded-2xl p-1 mb-6 border border-primary-700/30">
          <div className="flex gap-1">
            {[
              { id: 'tasks', label: '巡检任务', icon: <ClipboardList className="w-5 h-5" />, count: tasks.length },
              { id: 'workorders', label: '维修工单', icon: <Wrench className="w-5 h-5" />, count: workOrders.length },
              { id: 'devices', label: '设备列表', icon: <Cpu className="w-5 h-5" />, count: devices.length },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl transition-all ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-accent-400 to-accent-500 text-primary-900 font-semibold shadow-lg'
                    : 'text-primary-300 hover:text-white hover:bg-primary-700/50'
                }`}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
                <span className={`px-2 py-0.5 rounded-full text-xs ${
                  activeTab === tab.id ? 'bg-primary-900/30' : 'bg-primary-700'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'tasks' && (
          <div className="space-y-4">
            <div className="bg-primary-800/30 backdrop-blur-sm rounded-2xl p-4 border border-primary-700/30">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2 text-primary-300">
                  <Filter className="w-4 h-4" />
                  <span className="text-sm">状态筛选：</span>
                </div>
                {['all', 'pending', 'in_progress', 'completed', 'abnormal'].map(status => (
                  <button
                    key={status}
                    onClick={() => setTaskFilter(status)}
                    className={`px-4 py-2 rounded-lg text-sm transition-all ${
                      taskFilter === status
                        ? 'bg-accent-400 text-primary-900'
                        : 'bg-primary-700/50 text-primary-300 hover:bg-primary-700'
                    }`}
                  >
                    {status === 'all' ? '全部' : statusLabels[status]}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin w-8 h-8 border-4 border-accent-400 border-t-transparent rounded-full" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredTasks.map(task => (
                  <div
                    key={task.id}
                    className="bg-primary-800/50 backdrop-blur-sm rounded-2xl p-5 border border-primary-700/30 hover:border-accent-400/50 transition-all hover:shadow-lg hover:shadow-accent-400/10"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          task.deviceType === 'lighting' ? 'bg-yellow-500/20 text-yellow-400' :
                          task.deviceType === 'monitoring' ? 'bg-blue-500/20 text-blue-400' :
                          task.deviceType === 'fire' ? 'bg-red-500/20 text-red-400' :
                          'bg-gray-500/20 text-gray-400'
                        }`}>
                          {deviceTypeIcons[task.deviceType || 'other']}
                        </div>
                        <div>
                          <h3 className="text-white font-semibold">{task.deviceName}</h3>
                          <p className="text-primary-300 text-sm">
                            {deviceTypeLabels[task.deviceType || 'other']} · {task.location}
                          </p>
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[task.status]}`}>
                        {statusLabels[task.status]}
                      </span>
                    </div>

                    <div className="space-y-2 mb-4">
                      <div className="flex items-center gap-2 text-primary-300 text-sm">
                        <MapPin className="w-4 h-4" />
                        <span>区域：{task.location}</span>
                      </div>
                      <div className="flex items-center gap-2 text-primary-300 text-sm">
                        <Clock className="w-4 h-4" />
                        <span>计划时间：{task.scheduledDate} {task.scheduledTime}</span>
                      </div>
                      <div className="flex items-center gap-2 text-primary-300 text-sm">
                        <CheckCircle className="w-4 h-4" />
                        <span>检查项：{checkItems.length}项</span>
                      </div>
                      {task.inspectorName && (
                        <div className="flex items-center gap-2 text-primary-300 text-sm">
                          <Cpu className="w-4 h-4" />
                          <span>巡检员：{task.inspectorName}</span>
                        </div>
                      )}
                    </div>

                    <div className="mb-4">
                      <p className="text-primary-400 text-xs mb-2">检查项：</p>
                      <div className="flex flex-wrap gap-1">
                        {checkItems.map((item, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-1 bg-primary-700/50 rounded text-xs text-primary-300"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>

                    {task.status === 'pending' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setSelectedTask(task);
                            setShowQrModal(true);
                          }}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-accent-400 hover:bg-accent-500 text-primary-900 font-medium rounded-xl transition-colors"
                        >
                          <QrCode className="w-4 h-4" />
                          扫码签到
                        </button>
                      </div>
                    )}

                    {task.status === 'in_progress' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setSelectedTask(task);
                            setShowReportModal(true);
                          }}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 font-medium rounded-xl transition-colors"
                        >
                          <AlertTriangle className="w-4 h-4" />
                          异常上报
                        </button>
                        <button
                          onClick={async () => {
                            try {
                              const res = await api.inspection.reportAbnormality(
                                task.id.toString(),
                                '巡检正常'
                              );
                              if (res.code === 0) {
                                showToastMessage('巡检完成', 'success');
                                loadData();
                              }
                            } catch (error) {
                              showToastMessage('操作失败', 'error');
                            }
                          }}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-400 font-medium rounded-xl transition-colors"
                        >
                          <Check className="w-4 h-4" />
                          完成巡检
                        </button>
                      </div>
                    )}

                    {task.hasAbnormality && task.abnormalityDescription && (
                      <div className="mt-3 p-3 bg-red-500/20 rounded-xl border border-red-500/30">
                        <p className="text-red-400 text-sm">
                          <AlertTriangle className="w-4 h-4 inline mr-1" />
                          异常描述：{task.abnormalityDescription}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'workorders' && (
          <div className="space-y-4">
            <div className="bg-primary-800/30 backdrop-blur-sm rounded-2xl p-4 border border-primary-700/30">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2 text-primary-300">
                  <Filter className="w-4 h-4" />
                  <span className="text-sm">状态筛选：</span>
                </div>
                {['all', 'pending', 'accepted', 'processing', 'completed', 'escalated'].map(status => (
                  <button
                    key={status}
                    onClick={() => setWorkOrderFilter(status)}
                    className={`px-4 py-2 rounded-lg text-sm transition-all ${
                      workOrderFilter === status
                        ? 'bg-accent-400 text-primary-900'
                        : 'bg-primary-700/50 text-primary-300 hover:bg-primary-700'
                    }`}
                  >
                    {status === 'all' ? '全部' : workOrderStatusLabels[status]}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin w-8 h-8 border-4 border-accent-400 border-t-transparent rounded-full" />
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredWorkOrders.map(order => {
                  const overdue = isOverdue(order.deadline);
                  return (
                    <div
                      key={order.id}
                      className={`bg-primary-800/50 backdrop-blur-sm rounded-2xl p-5 border border-primary-700/30 hover:border-accent-400/50 transition-all hover:shadow-lg ${
                        overdue ? 'border-red-500/50 shadow-red-500/20' : 'hover:shadow-accent-400/10'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-white font-semibold">{order.title}</h3>
                            <span className={`px-2 py-0.5 rounded text-xs ${priorityColors[order.priority]}`}>
                              {priorityLabels[order.priority]}
                            </span>
                          </div>
                          <p className="text-primary-300 text-sm">
                            工单号：{order.orderNo}
                          </p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[order.status]}`}>
                          {workOrderStatusLabels[order.status]}
                        </span>
                      </div>

                      {overdue && (
                        <div className="mb-4 p-3 bg-red-500/20 rounded-xl border border-red-500/30">
                          <div className="flex items-center gap-2 text-red-400 text-sm">
                            <AlertTriangle className="w-4 h-4 animate-pulse" />
                            <span className="font-medium">警告：工单已超时，需立即处理！</span>
                          </div>
                        </div>
                      )}

                      <div className="space-y-2 mb-4">
                        <div className="flex items-center gap-2 text-primary-300 text-sm">
                          <AlertTriangle className="w-4 h-4" />
                          <span>问题描述：{order.description}</span>
                        </div>
                        <div className="flex items-center gap-2 text-primary-300 text-sm">
                          <Clock className="w-4 h-4" />
                          <span>创建时间：{new Date(order.createdAt).toLocaleString('zh-CN')}</span>
                        </div>
                        {order.handlerName && (
                          <div className="flex items-center gap-2 text-primary-300 text-sm">
                            <Cpu className="w-4 h-4" />
                            <span>处理人：{order.handlerName}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-sm">
                          <Clock className="w-4 h-4" />
                          <span className={overdue ? 'text-red-400 font-medium' : 'text-primary-300'}>
                            剩余时间：{getRemainingTime(order.deadline)}
                          </span>
                        </div>
                      </div>

                      {(order.status === 'pending' || order.status === 'accepted' || order.status === 'processing') && (
                        <div className="flex gap-2">
                          {order.status === 'pending' && (
                            <button
                              onClick={() => {
                                setSelectedWorkOrder(order);
                                setShowProcessModal(true);
                              }}
                              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-accent-400 hover:bg-accent-500 text-primary-900 font-medium rounded-xl transition-colors"
                            >
                              <Check className="w-4 h-4" />
                              处理工单
                            </button>
                          )}
                          {(order.status === 'accepted' || order.status === 'processing') && (
                            <>
                              <button
                                onClick={() => {
                                  setSelectedWorkOrder(order);
                                  setShowProcessModal(true);
                                }}
                                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-500/20 hover:bg-green-500/30 text-green-400 font-medium rounded-xl transition-colors"
                              >
                                <CheckCircle className="w-4 h-4" />
                                完成工单
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedWorkOrder(order);
                                  setShowEscalateModal(true);
                                }}
                                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 font-medium rounded-xl transition-colors"
                              >
                                <ArrowUpCircle className="w-4 h-4" />
                                升级工单
                              </button>
                            </>
                          )}
                        </div>
                      )}

                      {order.escalateReason && (
                        <div className="mt-3 p-3 bg-orange-500/20 rounded-xl border border-orange-500/30">
                          <p className="text-orange-400 text-sm">
                            <ArrowUpCircle className="w-4 h-4 inline mr-1" />
                            升级原因：{order.escalateReason}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'devices' && (
          <div className="space-y-4">
            <div className="bg-primary-800/30 backdrop-blur-sm rounded-2xl p-4 border border-primary-700/30">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2 text-primary-300">
                  <Filter className="w-4 h-4" />
                  <span className="text-sm">筛选：</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-primary-400 text-sm">状态：</span>
                  {['all', 'normal', 'fault', 'maintenance'].map(status => (
                    <button
                      key={status}
                      onClick={() => setDeviceFilter(status)}
                      className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                        deviceFilter === status
                          ? 'bg-accent-400 text-primary-900'
                          : 'bg-primary-700/50 text-primary-300 hover:bg-primary-700'
                      }`}
                    >
                      {status === 'all' ? '全部' : statusLabels[status]}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <span className="text-primary-400 text-sm">类型：</span>
                  {['all', 'lighting', 'monitoring', 'fire'].map(type => (
                    <button
                      key={type}
                      onClick={() => setDeviceTypeFilter(type)}
                      className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                        deviceTypeFilter === type
                          ? 'bg-accent-400 text-primary-900'
                          : 'bg-primary-700/50 text-primary-300 hover:bg-primary-700'
                      }`}
                    >
                      {type === 'all' ? '全部' : deviceTypeLabels[type]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {[
                { label: '设备总数', value: devices.length, color: 'from-blue-500' },
                { label: '正常运行', value: devices.filter(d => d.status === 'normal').length, color: 'from-green-500' },
                { label: '故障设备', value: devices.filter(d => d.status === 'fault').length, color: 'from-red-500' },
                { label: '维护中', value: devices.filter(d => d.status === 'maintenance').length, color: 'from-yellow-500' },
                { label: '照明设备', value: devices.filter(d => d.type === 'lighting').length, color: 'from-yellow-400' },
                { label: '监控设备', value: devices.filter(d => d.type === 'monitoring').length, color: 'from-blue-400' },
              ].map((stat, idx) => (
                <div
                  key={idx}
                  className="bg-primary-800/50 backdrop-blur-sm rounded-2xl p-4 border border-primary-700/30"
                >
                  <div className="text-primary-300 text-sm mb-1">{stat.label}</div>
                  <div className={`text-3xl font-bold bg-gradient-to-r ${stat.color} bg-clip-text text-transparent`}>
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin w-8 h-8 border-4 border-accent-400 border-t-transparent rounded-full" />
              </div>
            ) : (
              <div className="bg-primary-800/50 backdrop-blur-sm rounded-2xl border border-primary-700/30 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-primary-700/30">
                        <th className="text-left py-4 px-6 text-primary-300 font-medium text-sm">设备名称</th>
                        <th className="text-left py-4 px-6 text-primary-300 font-medium text-sm">类型</th>
                        <th className="text-left py-4 px-6 text-primary-300 font-medium text-sm">区域</th>
                        <th className="text-left py-4 px-6 text-primary-300 font-medium text-sm">状态</th>
                        <th className="text-left py-4 px-6 text-primary-300 font-medium text-sm">最后检查</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDevices.map(device => (
                        <tr
                          key={device.id}
                          className="border-b border-primary-700/20 hover:bg-primary-700/20 transition-colors"
                        >
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                device.type === 'lighting' ? 'bg-yellow-500/20 text-yellow-400' :
                                device.type === 'monitoring' ? 'bg-blue-500/20 text-blue-400' :
                                device.type === 'fire' ? 'bg-red-500/20 text-red-400' :
                                'bg-gray-500/20 text-gray-400'
                              }`}>
                                {deviceTypeIcons[device.type || 'other']}
                              </div>
                              <div>
                                <p className="text-white font-medium">{device.name}</p>
                                <p className="text-primary-400 text-xs">{device.qrCode}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-6 text-primary-300 text-sm">
                            {deviceTypeLabels[device.type]}
                          </td>
                          <td className="py-4 px-6 text-primary-300 text-sm">
                            {device.location}
                          </td>
                          <td className="py-4 px-6">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[device.status]}`}>
                              {statusLabels[device.status]}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-primary-300 text-sm">
                            {device.lastCheckDate || '--'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {showQrModal && selectedTask && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-primary-800 rounded-2xl p-6 max-w-md w-full border border-primary-700/50 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">扫码签到</h3>
              <button
                onClick={() => {
                  setShowQrModal(false);
                  setQrCode('');
                  setSelectedTask(null);
                }}
                className="text-primary-400 hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="p-4 bg-primary-900/50 rounded-xl">
                <p className="text-primary-300 text-sm mb-2">设备信息</p>
                <p className="text-white font-medium">{selectedTask.deviceName}</p>
                <p className="text-primary-400 text-sm">{selectedTask.location}</p>
              </div>
              <div>
                <label className="block text-primary-300 text-sm mb-2">请扫描设备二维码</label>
                <input
                  type="text"
                  value={qrCode}
                  onChange={(e) => setQrCode(e.target.value)}
                  placeholder="请输入或扫描设备二维码"
                  className="w-full px-4 py-3 bg-primary-900/50 border border-primary-700 rounded-xl text-white placeholder-primary-500 focus:outline-none focus:border-accent-400 transition-colors"
                />
              </div>
              <div className="flex justify-center py-4">
                <div className="w-48 h-48 bg-white rounded-xl flex items-center justify-center">
                  <div className="text-center">
                    <QrCode className="w-32 h-32 text-primary-800 mx-auto mb-2" />
                    <p className="text-primary-600 text-xs">模拟扫码区域</p>
                  </div>
                </div>
              </div>
              <p className="text-primary-400 text-xs text-center">
                请使用摄像头扫描设备上的二维码
              </p>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowQrModal(false);
                  setQrCode('');
                  setSelectedTask(null);
                }}
                className="flex-1 px-4 py-3 bg-primary-700 hover:bg-primary-600 text-white rounded-xl transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleCheckin}
                disabled={!qrCode}
                className="flex-1 px-4 py-3 bg-accent-400 hover:bg-accent-500 text-primary-900 font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                确认签到
              </button>
            </div>
          </div>
        </div>
      )}

      {showReportModal && selectedTask && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-primary-800 rounded-2xl p-6 max-w-md w-full border border-primary-700/50 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">异常上报</h3>
              <button
                onClick={() => {
                  setShowReportModal(false);
                  setReportDescription('');
                  setSelectedTask(null);
                }}
                className="text-primary-400 hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
                <p className="text-red-400 text-sm">
                  <AlertTriangle className="w-4 h-4 inline mr-2" />
                  请详细描述发现的异常情况
                </p>
              </div>
              <div>
                <label className="block text-primary-300 text-sm mb-2">设备名称</label>
                <div className="px-4 py-3 bg-primary-900/50 border border-primary-700 rounded-xl text-white">
                  {selectedTask.deviceName}
                </div>
              </div>
              <div>
                <label className="block text-primary-300 text-sm mb-2">异常描述</label>
                <textarea
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                  placeholder="请详细描述异常情况..."
                  rows={4}
                  className="w-full px-4 py-3 bg-primary-900/50 border border-primary-700 rounded-xl text-white placeholder-primary-500 focus:outline-none focus:border-accent-400 transition-colors resize-none"
                />
              </div>
              <div>
                <label className="block text-primary-300 text-sm mb-2">上传照片（可选）</label>
                <div className="flex items-center justify-center w-full h-24 border-2 border-dashed border-primary-700 rounded-xl hover:border-accent-400 transition-colors cursor-pointer">
                  <div className="text-center">
                    <Camera className="w-8 h-8 text-primary-400 mx-auto mb-1" />
                    <p className="text-primary-400 text-xs">点击或拖拽上传照片</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowReportModal(false);
                  setReportDescription('');
                  setSelectedTask(null);
                }}
                className="flex-1 px-4 py-3 bg-primary-700 hover:bg-primary-600 text-white rounded-xl transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleReportAbnormality}
                disabled={!reportDescription.trim()}
                className="flex-1 px-4 py-3 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                提交上报
              </button>
            </div>
          </div>
        </div>
      )}

      {showProcessModal && selectedWorkOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-primary-800 rounded-2xl p-6 max-w-md w-full border border-primary-700/50 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">
                {selectedWorkOrder.status === 'pending' ? '接单处理' : '完成工单'}
              </h3>
              <button
                onClick={() => {
                  setShowProcessModal(false);
                  setProcessNote('');
                  setSelectedWorkOrder(null);
                }}
                className="text-primary-400 hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="p-4 bg-primary-900/50 rounded-xl">
                <p className="text-primary-300 text-sm mb-1">工单信息</p>
                <p className="text-white font-medium">{selectedWorkOrder.title}</p>
                <p className="text-primary-400 text-sm">{selectedWorkOrder.description}</p>
              </div>
              <div>
                <label className="block text-primary-300 text-sm mb-2">处理备注</label>
                <textarea
                  value={processNote}
                  onChange={(e) => setProcessNote(e.target.value)}
                  placeholder={selectedWorkOrder.status === 'pending' ? '请输入接单备注...' : '请输入完成说明...'}
                  rows={3}
                  className="w-full px-4 py-3 bg-primary-900/50 border border-primary-700 rounded-xl text-white placeholder-primary-500 focus:outline-none focus:border-accent-400 transition-colors resize-none"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowProcessModal(false);
                  setProcessNote('');
                  setSelectedWorkOrder(null);
                }}
                className="flex-1 px-4 py-3 bg-primary-700 hover:bg-primary-600 text-white rounded-xl transition-colors"
              >
                取消
              </button>
              <button
                onClick={() => handleProcessWorkOrder(selectedWorkOrder.status === 'pending' ? 'accept' : 'complete')}
                className="flex-1 px-4 py-3 bg-accent-400 hover:bg-accent-500 text-primary-900 font-semibold rounded-xl transition-colors"
              >
                {selectedWorkOrder.status === 'pending' ? '确认接单' : '确认完成'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEscalateModal && selectedWorkOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-primary-800 rounded-2xl p-6 max-w-md w-full border border-primary-700/50 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">升级工单</h3>
              <button
                onClick={() => {
                  setShowEscalateModal(false);
                  setEscalateReason('');
                  setSelectedWorkOrder(null);
                }}
                className="text-primary-400 hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="p-4 bg-orange-500/10 border border-orange-500/30 rounded-xl">
                <p className="text-orange-400 text-sm">
                  <ArrowUpCircle className="w-4 h-4 inline mr-2" />
                  工单将升级至区域经理处理
                </p>
              </div>
              <div className="p-4 bg-primary-900/50 rounded-xl">
                <p className="text-primary-300 text-sm mb-1">工单信息</p>
                <p className="text-white font-medium">{selectedWorkOrder.title}</p>
                <p className="text-primary-400 text-sm">{selectedWorkOrder.description}</p>
              </div>
              <div>
                <label className="block text-primary-300 text-sm mb-2">升级原因</label>
                <textarea
                  value={escalateReason}
                  onChange={(e) => setEscalateReason(e.target.value)}
                  placeholder="请输入升级原因..."
                  rows={3}
                  className="w-full px-4 py-3 bg-primary-900/50 border border-primary-700 rounded-xl text-white placeholder-primary-500 focus:outline-none focus:border-accent-400 transition-colors resize-none"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowEscalateModal(false);
                  setEscalateReason('');
                  setSelectedWorkOrder(null);
                }}
                className="flex-1 px-4 py-3 bg-primary-700 hover:bg-primary-600 text-white rounded-xl transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleEscalateWorkOrder}
                disabled={!escalateReason.trim()}
                className="flex-1 px-4 py-3 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                确认升级
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inspection;
