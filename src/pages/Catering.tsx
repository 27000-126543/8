import { useState, useEffect } from 'react';
import {
  Coffee,
  ShoppingCart,
  ClipboardList,
  BarChart3,
  Plus,
  Minus,
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ChefHat,
  Flame,
  Star,
  RefreshCw,
  X,
  ArrowRight,
  Award,
  DollarSign,
  Package,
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
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { api } from '../utils/api';
import type { Dish, Order, OrderItem, SalesStat } from '../../shared/types';

const COLORS = ['#00E1B2', '#285CD0', '#94A3B8', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

type TabType = 'menu' | 'orders' | 'statistics';

interface CartItem {
  dish: Dish;
  quantity: number;
}

interface MenuResponse {
  dishes: Dish[];
  recommendations: Dish[];
}

interface OrdersResponse {
  list: Order[];
  total: number;
  page: number;
  pageSize: number;
}

interface SalesResponse {
  statistics: SalesStat[];
  topDishes: Dish[];
}

const Catering = () => {
  const [activeTab, setActiveTab] = useState<TabType>('menu');
  const [loading, setLoading] = useState(false);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [recommendations, setRecommendations] = useState<Dish[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [salesStats, setSalesStats] = useState<SalesStat[]>([]);
  const [topDishes, setTopDishes] = useState<Dish[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (activeTab === 'menu') {
      fetchMenu();
    } else if (activeTab === 'orders') {
      fetchOrders();
    } else if (activeTab === 'statistics') {
      fetchStatistics();
    }
  }, [activeTab]);

  const fetchMenu = async () => {
    setLoading(true);
    try {
      const res = await api.catering.getMenu();
      if (res.code === 0) {
        const data = res.data as MenuResponse;
        setDishes(data.dishes);
        setRecommendations(data.recommendations);
      }
    } catch (error) {
      console.error('获取菜单失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await api.catering.getOrders();
      if (res.code === 0) {
        const data = res.data as OrdersResponse;
        setOrders(data.list);
      }
    } catch (error) {
      console.error('获取订单失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    setLoading(true);
    try {
      const res = await api.catering.getSalesStatistics();
      if (res.code === 0) {
        const data = res.data as SalesResponse;
        setSalesStats(data.statistics);
        setTopDishes(data.topDishes);
      }
    } catch (error) {
      console.error('获取统计数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const categories = ['all', ...new Set(dishes.map((d) => d.category).filter(Boolean))];

  const filteredDishes = selectedCategory === 'all'
    ? dishes
    : dishes.filter((d) => d.category === selectedCategory);

  const addToCart = (dish: Dish) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.dish.id === dish.id);
      if (existing) {
        return prev.map((item) =>
          item.dish.id === dish.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { dish, quantity: 1 }];
    });
  };

  const removeFromCart = (dishId: number) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.dish.id === dishId);
      if (existing && existing.quantity > 1) {
        return prev.map((item) =>
          item.dish.id === dishId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        );
      }
      return prev.filter((item) => item.dish.id !== dishId);
    });
  };

  const getCartTotal = () => {
    return cart.reduce((sum, item) => sum + item.dish.price * item.quantity, 0);
  };

  const getCartCount = () => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    
    const shopId = cart[0].dish.shopId.toString();
    const items = cart.map((item) => ({
      itemId: item.dish.id.toString(),
      quantity: item.quantity,
    }));

    try {
      const res = await api.catering.createOrder(items, shopId);
      if (res.code === 0) {
        setCart([]);
        setShowCart(false);
        fetchOrders();
        alert('下单成功！');
      }
    } catch (error) {
      console.error('下单失败:', error);
      alert('下单失败，请重试');
    }
  };

  const handlePickup = async (orderId: number) => {
    try {
      const res = await api.catering.pickupOrder(orderId.toString());
      if (res.code === 0) {
        fetchOrders();
        alert('取餐确认成功！');
      }
    } catch (error) {
      console.error('取餐失败:', error);
      alert('取餐失败，请重试');
    }
  };

  const handleCancel = async (orderId: number) => {
    if (!confirm('确定要取消此订单吗？')) return;
    
    try {
      const res = await api.catering.cancelOrder(orderId.toString());
      if (res.code === 0) {
        fetchOrders();
        alert('订单已取消');
      }
    } catch (error) {
      console.error('取消失败:', error);
      alert('取消失败，请重试');
    }
  };

  const getOrderTimeoutMinutes = (order: Order) => {
    if (!order.pickupDeadline) return 0;
    const deadline = new Date(order.pickupDeadline).getTime();
    const current = now.getTime();
    return Math.max(0, Math.ceil((deadline - current) / 60000));
  };

  const isOrderUrgent = (order: Order) => {
    const minutes = getOrderTimeoutMinutes(order);
    return minutes > 0 && minutes <= 30 && order.status !== 'completed' && order.status !== 'cancelled';
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-700',
      preparing: 'bg-blue-100 text-blue-700',
      ready: 'bg-green-100 text-green-700',
      completed: 'bg-gray-100 text-gray-700',
      cancelled: 'bg-red-100 text-red-700',
      expired: 'bg-red-100 text-red-700',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      pending: '待处理',
      preparing: '制作中',
      ready: '待取餐',
      completed: '已完成',
      cancelled: '已取消',
      expired: '已过期',
    };
    return labels[status] || status;
  };

  const getTrendData = () => {
    return salesStats.map((stat) => ({
      name: stat.category,
      销售额: stat.amount,
      订单数: stat.orderCount,
    }));
  };

  const getTopDishData = () => {
    return topDishes.slice(0, 10).map((dish) => ({
      name: dish.name,
      销量: dish.salesCount,
      收入: dish.price * dish.salesCount,
    }));
  };

  const getCategoryPieData = () => {
    return salesStats.map((stat) => ({
      name: stat.category,
      value: stat.amount,
    }));
  };

  const tabs = [
    { key: 'menu' as TabType, label: '菜单点餐', icon: <Coffee className="w-5 h-5" /> },
    { key: 'orders' as TabType, label: '订单管理', icon: <ClipboardList className="w-5 h-5" /> },
    { key: 'statistics' as TabType, label: '销售统计', icon: <BarChart3 className="w-5 h-5" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-primary-800 to-primary-600 rounded-2xl p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-accent-300 rounded-xl flex items-center justify-center">
              <ChefHat className="w-8 h-8 text-primary-800" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">餐饮服务中心</h1>
              <p className="text-primary-200 text-sm">智慧点餐 · 高效管理 · 数据分析</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-3xl font-bold text-accent-300">
                ¥{salesStats.reduce((sum, s) => sum + s.amount, 0).toLocaleString()}
              </p>
              <p className="text-primary-200 text-xs">今日销售额</p>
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
              {tab.key === 'orders' && orders.filter((o) => isOrderUrgent(o)).length > 0 && (
                <span className="w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center animate-pulse">
                  {orders.filter((o) => isOrderUrgent(o)).length}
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

          {!loading && activeTab === 'menu' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-r from-accent-50 to-primary-50 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Flame className="w-5 h-5 text-orange-500" />
                  <h3 className="font-semibold text-gray-800">🔥 热门推荐</h3>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                  {recommendations.map((dish) => (
                    <div
                      key={dish.id}
                      className="bg-white rounded-xl p-3 shadow-sm hover:shadow-md transition-all cursor-pointer border-2 border-transparent hover:border-accent-300"
                      onClick={() => addToCart(dish)}
                    >
                      <div className="relative">
                        <div className="w-full h-20 bg-gradient-to-br from-primary-100 to-accent-100 rounded-lg flex items-center justify-center mb-2">
                          <Coffee className="w-8 h-8 text-primary-500" />
                        </div>
                        <span className="absolute top-1 right-1 px-2 py-0.5 bg-orange-500 text-white text-xs rounded-full flex items-center gap-1">
                          <Star className="w-3 h-3 fill-current" /> 推荐
                        </span>
                      </div>
                      <h4 className="font-medium text-gray-800 text-sm truncate">{dish.name}</h4>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-primary-600 font-bold">¥{dish.price}</span>
                        <span className="text-xs text-gray-400">已售{dish.salesCount}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                      selectedCategory === cat
                        ? 'bg-primary-600 text-white shadow-md'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {cat === 'all' ? '全部' : cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredDishes.map((dish) => (
                  <div
                    key={dish.id}
                    className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all border border-gray-100"
                  >
                    <div className="relative">
                      <div className="w-full h-32 bg-gradient-to-br from-primary-100 to-accent-100 rounded-lg flex items-center justify-center mb-3">
                        <Coffee className="w-12 h-12 text-primary-500" />
                      </div>
                      {dish.isRecommended && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 bg-accent-500 text-white text-xs rounded-full">
                          推荐
                        </span>
                      )}
                    </div>
                    <div className="mb-2">
                      <h4 className="font-semibold text-gray-800">{dish.name}</h4>
                      {dish.category && (
                        <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded">
                          {dish.category}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xl font-bold text-primary-600">¥{dish.price}</span>
                        <p className="text-xs text-gray-400 mt-1">销量 {dish.salesCount}</p>
                      </div>
                      <button
                        onClick={() => addToCart(dish)}
                        className="w-10 h-10 bg-primary-600 hover:bg-primary-700 text-white rounded-full flex items-center justify-center transition-colors shadow-md hover:shadow-lg"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!loading && activeTab === 'orders' && (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className={`bg-white rounded-xl p-5 shadow-sm border-l-4 transition-all ${
                    isOrderUrgent(order)
                      ? 'border-orange-500 bg-orange-50/30'
                      : order.status === 'completed'
                      ? 'border-green-500'
                      : order.status === 'cancelled' || order.status === 'expired'
                      ? 'border-gray-300'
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
                        {isOrderUrgent(order) && (
                          <span className="flex items-center gap-1 px-2 py-1 bg-orange-100 text-orange-600 rounded-full text-xs animate-pulse">
                            <Clock className="w-3 h-3" />
                            剩余 {getOrderTimeoutMinutes(order)} 分钟
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 mt-1">
                        {order.shopName} · {new Date(order.createdAt).toLocaleString('zh-CN')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-primary-600">¥{order.totalAmount}</p>
                      <p className="text-xs text-gray-400">取餐号: #{order.id.toString().padStart(3, '0')}</p>
                    </div>
                  </div>

                  {order.items && order.items.length > 0 && (
                    <div className="bg-gray-50 rounded-lg p-3 mb-3">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between py-1 text-sm">
                          <span className="text-gray-700">
                            {item.dishName} × {item.quantity}
                          </span>
                          <span className="text-gray-500">¥{item.subtotal}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {order.status !== 'completed' && order.status !== 'cancelled' && order.status !== 'expired' && (
                    <div className="flex justify-end gap-3">
                      <button
                        onClick={() => handleCancel(order.id)}
                        className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg text-sm font-medium transition-colors flex items-center gap-1"
                      >
                        <XCircle className="w-4 h-4" />
                        取消订单
                      </button>
                      <button
                        onClick={() => handlePickup(order.id)}
                        className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-1 shadow-md"
                      >
                        <CheckCircle className="w-4 h-4" />
                        确认取餐
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {orders.length === 0 && (
                <div className="text-center py-12">
                  <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">暂无订单</p>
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
                      <p className="text-primary-100 text-sm">今日销售额</p>
                      <p className="text-3xl font-bold mt-1">
                        ¥{salesStats.reduce((sum, s) => sum + s.amount, 0).toLocaleString()}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                      <DollarSign className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mt-3 text-sm">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-primary-100">较昨日 +12.5%</span>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-accent-400 to-accent-600 rounded-xl p-5 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-accent-100 text-sm">今日订单数</p>
                      <p className="text-3xl font-bold mt-1">
                        {salesStats.reduce((sum, s) => sum + s.orderCount, 0)}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                      <ClipboardList className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mt-3 text-sm">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-accent-100">较昨日 +8.3%</span>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl p-5 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-yellow-100 text-sm">菜品数量</p>
                      <p className="text-3xl font-bold mt-1">{dishes.length}</p>
                    </div>
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                      <Coffee className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mt-3 text-sm">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-yellow-100">在售中</span>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl p-5 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-purple-100 text-sm">客单价</p>
                      <p className="text-3xl font-bold mt-1">
                        ¥{(salesStats.reduce((sum, s) => sum + s.amount, 0) / Math.max(1, salesStats.reduce((sum, s) => sum + s.orderCount, 0))).toFixed(2)}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                      <Award className="w-6 h-6" />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mt-3 text-sm">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-purple-100">较昨日 +5.2%</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">分类销售趋势</h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={getTrendData()}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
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
                        <Line
                          type="monotone"
                          dataKey="销售额"
                          stroke="#285CD0"
                          strokeWidth={2}
                          dot={{ fill: '#285CD0', strokeWidth: 2 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="订单数"
                          stroke="#00E1B2"
                          strokeWidth={2}
                          dot={{ fill: '#00E1B2', strokeWidth: 2 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-xl p-6 shadow-sm">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">销售分类占比</h3>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={getCategoryPieData()}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={90}
                          paddingAngle={2}
                          dataKey="value"
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {getCategoryPieData().map((entry, index) => (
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
                          formatter={(value: number) => [`¥${value.toLocaleString()}`, '销售额']}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">🏆 热销菜品排行 TOP 10</h3>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={getTopDishData()} layout="vertical" margin={{ left: 100 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11 }} stroke="#9CA3AF" />
                      <YAxis
                        type="category"
                        dataKey="name"
                        tick={{ fontSize: 11 }}
                        stroke="#9CA3AF"
                        width={100}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'white',
                          border: 'none',
                          borderRadius: '12px',
                          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                        }}
                      />
                      <Legend />
                      <Bar dataKey="销量" radius={[0, 4, 4, 0]}>
                        {getTopDishData().map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={index === 0 ? '#F59E0B' : index === 1 ? '#94A3B8' : index === 2 ? '#B45309' : '#285CD0'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {activeTab === 'menu' && (
        <>
          <button
            onClick={() => setShowCart(true)}
            className="fixed bottom-6 right-6 w-16 h-16 bg-primary-600 hover:bg-primary-700 text-white rounded-full shadow-lg hover:shadow-xl transition-all flex items-center justify-center"
          >
            <ShoppingCart className="w-6 h-6" />
            {getCartCount() > 0 && (
              <span className="absolute -top-1 -right-1 w-6 h-6 bg-accent-400 text-white text-xs rounded-full flex items-center justify-center font-bold">
                {getCartCount()}
              </span>
            )}
          </button>

          {showCart && (
            <div className="fixed inset-0 bg-black/50 z-50 flex justify-end">
              <div className="w-full max-w-md bg-white h-full flex flex-col animate-slide-in">
                <div className="flex items-center justify-between p-4 border-b border-gray-100">
                  <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5 text-primary-600" />
                    购物车
                  </h3>
                  <button
                    onClick={() => setShowCart(false)}
                    className="w-8 h-8 hover:bg-gray-100 rounded-full flex items-center justify-center"
                  >
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>

                <div className="flex-1 overflow-auto p-4">
                  {cart.length === 0 ? (
                    <div className="text-center py-12">
                      <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-500">购物车是空的</p>
                      <p className="text-gray-400 text-sm mt-1">去添加一些美食吧~</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {cart.map((item) => (
                        <div key={item.dish.id} className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                          <div className="w-14 h-14 bg-gradient-to-br from-primary-100 to-accent-100 rounded-lg flex items-center justify-center flex-shrink-0">
                            <Coffee className="w-6 h-6 text-primary-500" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-gray-800 truncate">{item.dish.name}</h4>
                            <p className="text-primary-600 font-bold">¥{item.dish.price}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => removeFromCart(item.dish.id)}
                              className="w-8 h-8 bg-white border border-gray-200 rounded-full flex items-center justify-center hover:bg-gray-50"
                            >
                              <Minus className="w-4 h-4 text-gray-600" />
                            </button>
                            <span className="w-8 text-center font-medium">{item.quantity}</span>
                            <button
                              onClick={() => addToCart(item.dish)}
                              className="w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center hover:bg-primary-700"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {cart.length > 0 && (
                  <div className="border-t border-gray-100 p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">共 {getCartCount()} 件商品</span>
                      <div className="text-right">
                        <span className="text-gray-500 text-sm">合计: </span>
                        <span className="text-2xl font-bold text-primary-600">¥{getCartTotal().toFixed(2)}</span>
                      </div>
                    </div>
                    <button
                      onClick={handleCheckout}
                      className="w-full py-4 bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-700 hover:to-primary-600 text-white font-semibold rounded-xl transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                    >
                      立即下单
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      <style>{`
        @keyframes slide-in {
          from {
            transform: translateX(100%);
          }
          to {
            transform: translateX(0);
          }
        }
        .animate-slide-in {
          animation: slide-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default Catering;
