import { useState, useEffect } from 'react';
import {
  Users,
  Shield,
  Settings,
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  User,
  Mail,
  Phone,
  Building,
  Clock,
  Lock,
  ChevronDown,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../utils/api';
import type { User as UserType, UserRole, SystemConfig } from '../../shared/types';

const Permissions = () => {
  const [activeTab, setActiveTab] = useState<'users' | 'roles' | 'config'>('users');
  const [users, setUsers] = useState<UserType[]>([]);
  const [config, setConfig] = useState<SystemConfig | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [formData, setFormData] = useState({
    username: '',
    password: '',
    realName: '',
    email: '',
    phone: '',
    role: 'merchant' as UserRole,
    serviceArea: '',
    storeId: '',
    status: 'active' as 'active' | 'inactive',
  });

  const roleLabels: Record<UserRole, string> = {
    admin: '系统管理员',
    manager: '区域经理',
    inspector: '巡查员',
    merchant: '商户',
  };

  const roleColors: Record<UserRole, string> = {
    admin: 'bg-red-100 text-red-700',
    manager: 'bg-purple-100 text-purple-700',
    inspector: 'bg-blue-100 text-blue-700',
    merchant: 'bg-green-100 text-green-700',
  };

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    if (activeTab === 'users') {
      const response = await api.permissions.getUsers();
      if (response.code === 200) {
        setUsers(response.data as UserType[]);
      }
    } else if (activeTab === 'config') {
      const response = await api.permissions.getConfig();
      if (response.code === 200) {
        setConfig(response.data as SystemConfig);
      }
    }
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  const openCreateModal = () => {
    setEditingUser(null);
    setFormData({
      username: '',
      password: '',
      realName: '',
      email: '',
      phone: '',
      role: 'merchant',
      serviceArea: '',
      storeId: '',
      status: 'active',
    });
    setShowUserModal(true);
  };

  const openEditModal = (user: UserType) => {
    setEditingUser(user);
    setFormData({
      username: user.username,
      password: '',
      realName: user.realName,
      email: user.email || '',
      phone: user.phone || '',
      role: user.role,
      serviceArea: user.serviceArea || '',
      storeId: user.storeId || '',
      status: user.status,
    });
    setShowUserModal(true);
  };

  const handleSubmit = async () => {
    if (!formData.username || !formData.realName) {
      showMessage('error', '请填写必填字段');
      return;
    }
    if (!editingUser && !formData.password) {
      showMessage('error', '请设置密码');
      return;
    }

    setLoading(true);
    try {
      const userData = { ...formData };
      if (!formData.password) {
        delete (userData as any).password;
      }

      let response;
      if (editingUser) {
        response = await api.permissions.updateUser(String(editingUser.id), userData);
      } else {
        response = await api.permissions.createUser(userData);
      }

      if (response.code === 200) {
        showMessage('success', editingUser ? '用户更新成功' : '用户创建成功');
        setShowUserModal(false);
        loadData();
      } else {
        showMessage('error', response.message);
      }
    } catch (error) {
      showMessage('error', '操作失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleConfigChange = async (key: keyof SystemConfig, value: any) => {
    if (!config) return;
    
    const newConfig = { ...config, [key]: value };
    const response = await api.permissions.updateConfig(newConfig);
    if (response.code === 200) {
      setConfig(newConfig);
      showMessage('success', '配置更新成功');
    } else {
      showMessage('error', response.message);
    }
  };

  const rolePermissions = {
    admin: [
      '全局数据查看',
      '用户管理',
      '系统配置',
      '所有功能模块',
      '数据导出',
      '规则调整',
    ],
    manager: [
      '所辖服务区数据',
      '设备巡检管理',
      '工单升级处理',
      '运营报表查看',
      '数据导出',
    ],
    inspector: [
      '巡检任务查看',
      '扫码签到',
      '异常上报',
      '工单处理',
    ],
    merchant: [
      '本店数据查看',
      '订单管理',
      '菜单管理',
      '销售统计',
    ],
  };

  return (
    <div className="space-y-6">
      {/* Message Alert */}
      {message && (
        <div
          className={`fixed top-20 right-6 z-50 px-6 py-3 rounded-xl shadow-lg flex items-center gap-3 animate-bounce ${
            message.type === 'success'
              ? 'bg-green-500 text-white'
              : 'bg-red-500 text-white'
          }`}
        >
          {message.type === 'success' ? (
            <Check className="w-5 h-5" />
          ) : (
            <AlertTriangle className="w-5 h-5" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">权限管理</h1>
            <p className="text-gray-500 mt-1">管理系统用户、角色权限和系统配置</p>
          </div>
          {activeTab === 'users' && (
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl transition shadow-lg shadow-primary-200"
            >
              <Plus className="w-5 h-5" />
              新增用户
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mt-6">
          {[
            { key: 'users', label: '用户管理', icon: <Users className="w-4 h-4" /> },
            { key: 'roles', label: '角色权限', icon: <Shield className="w-4 h-4" /> },
            { key: 'config', label: '系统配置', icon: <Settings className="w-4 h-4" /> },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-medium transition ${
                activeTab === tab.key
                  ? 'bg-primary-600 text-white shadow-lg shadow-primary-200'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    用户信息
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    角色
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    服务区/店铺
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    状态
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    创建时间
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-800">{user.realName}</p>
                          <p className="text-sm text-gray-500">@{user.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${roleColors[user.role]}`}>
                        {roleLabels[user.role]}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <p className="text-gray-800">{user.serviceArea || '-'}</p>
                        <p className="text-gray-400">{user.storeId || ''}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          user.status === 'active'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {user.status === 'active' ? '正常' : '禁用'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(user.createdAt).toLocaleDateString('zh-CN')}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => openEditModal(user)}
                        className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Roles Tab */}
      {activeTab === 'roles' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {(Object.keys(roleLabels) as UserRole[]).map((role) => (
            <div
              key={role}
              className="bg-white rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition"
            >
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${roleColors[role]}`}>
                    {roleLabels[role]}
                  </span>
                  <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                    <Shield className="w-5 h-5 text-primary-600" />
                  </div>
                </div>
                <p className="text-gray-500 text-sm mt-4">
                  {role === 'admin' && '拥有系统所有权限，可以管理用户和配置'}
                  {role === 'manager' && '管理所辖服务区，处理工单升级'}
                  {role === 'inspector' && '执行巡检任务，上报设备异常'}
                  {role === 'merchant' && '管理本店订单和查看销售数据'}
                </p>
              </div>
              <div className="p-6">
                <p className="text-xs font-semibold text-gray-400 uppercase mb-3">权限列表</p>
                <ul className="space-y-2">
                  {rolePermissions[role].map((perm, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-sm text-gray-600">
                      <Check className="w-4 h-4 text-green-500" />
                      {perm}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Config Tab */}
      {activeTab === 'config' && config && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 停车配置 */}
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary-600" />
              停车管理配置
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  车位锁定超时时间（分钟）
                </label>
                <input
                  type="number"
                  value={config.parkingLockTimeout}
                  onChange={(e) => handleConfigChange('parkingLockTimeout', parseInt(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  免费停车时长（分钟）
                </label>
                <input
                  type="number"
                  value={config.freeParkingTime}
                  onChange={(e) => handleConfigChange('freeParkingTime', parseInt(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* 订单配置 */}
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary-600" />
              订单管理配置
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  订单取餐超时时间（分钟）
                </label>
                <input
                  type="number"
                  value={config.orderPickupTimeout}
                  onChange={(e) => handleConfigChange('orderPickupTimeout', parseInt(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  推荐菜品数量
                </label>
                <input
                  type="number"
                  value={config.recommendedItemsCount}
                  onChange={(e) => handleConfigChange('recommendedItemsCount', parseInt(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* 工单配置 */}
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-primary-600" />
              工单管理配置
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  工单升级超时时间（小时）
                </label>
                <input
                  type="number"
                  value={config.workOrderEscalationHours}
                  onChange={(e) => handleConfigChange('workOrderEscalationHours', parseInt(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  保洁触发阈值（使用次数）
                </label>
                <input
                  type="number"
                  value={config.cleaningTriggerThreshold}
                  onChange={(e) => handleConfigChange('cleaningTriggerThreshold', parseInt(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* 数据刷新配置 */}
          <div className="bg-white rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Settings className="w-5 h-5 text-primary-600" />
              数据刷新配置
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  大屏数据刷新间隔（秒）
                </label>
                <input
                  type="number"
                  value={config.dashboardRefreshInterval}
                  onChange={(e) => handleConfigChange('dashboardRefreshInterval', parseInt(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  巡检周期（天）
                </label>
                <input
                  type="number"
                  value={config.inspectionCycleDays}
                  onChange={(e) => handleConfigChange('inspectionCycleDays', parseInt(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* User Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">
                {editingUser ? '编辑用户' : '新增用户'}
              </h2>
              <button
                onClick={() => setShowUserModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    用户名 *
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                      placeholder="请输入用户名"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {editingUser ? '新密码' : '密码 *'}
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                      placeholder={editingUser ? '不修改请留空' : '请输入密码'}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  真实姓名 *
                </label>
                <input
                  type="text"
                  value={formData.realName}
                  onChange={(e) => setFormData({ ...formData, realName: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  placeholder="请输入真实姓名"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    邮箱
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                      placeholder="请输入邮箱"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    手机号
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                      placeholder="请输入手机号"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  角色
                </label>
                <div className="relative">
                  <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as UserRole })}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none appearance-none bg-white"
                  >
                    {(Object.keys(roleLabels) as UserRole[]).map((role) => (
                      <option key={role} value={role}>
                        {roleLabels[role]}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    服务区
                  </label>
                  <div className="relative">
                    <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={formData.serviceArea}
                      onChange={(e) => setFormData({ ...formData, serviceArea: e.target.value })}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                      placeholder="所属服务区"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    店铺ID
                  </label>
                  <input
                    type="text"
                    value={formData.storeId}
                    onChange={(e) => setFormData({ ...formData, storeId: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                    placeholder="商户专用"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  状态
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      value="active"
                      checked={formData.status === 'active'}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                      className="w-4 h-4 text-primary-600"
                    />
                    <span className="text-sm text-gray-700">正常</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      value="inactive"
                      checked={formData.status === 'inactive'}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                      className="w-4 h-4 text-primary-600"
                    />
                    <span className="text-sm text-gray-700">禁用</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => setShowUserModal(false)}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition"
              >
                取消
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center gap-2 px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-xl transition disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {loading ? '保存中...' : '保存'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Permissions;
