import { Response } from 'express';
import { AuthRequest, success, error } from '../middleware/auth';
import { db } from '../data/database';
import type { Order, OrderItem, Dish, SalesStat } from '../../shared/types';

export const getMenu = (req: AuthRequest, res: Response) => {
  const { category, shopId } = req.query;
  
  let dishes = [...db.dishes];
  
  if (category) {
    dishes = dishes.filter(d => d.category === category);
  }
  
  if (shopId) {
    dishes = dishes.filter(d => d.shopId === Number(shopId));
  } else if (req.user?.role === 'merchant' && req.user.shopId) {
    dishes = dishes.filter(d => d.shopId === req.user!.shopId);
  }
  
  const recommendations = dishes.filter(d => d.isRecommended).sort((a, b) => b.salesCount - a.salesCount).slice(0, 5);
  const sortedDishes = dishes.sort((a, b) => b.salesCount - a.salesCount);
  
  return success(res, { dishes: sortedDishes, recommendations });
};

export const createOrder = (req: AuthRequest, res: Response) => {
  const { items, shopId, takeaway } = req.body;
  
  if (!items || !Array.isArray(items) || items.length === 0) {
    return error(res, '订单项不能为空');
  }
  
  if (!shopId) {
    return error(res, '店铺ID不能为空');
  }
  
  const shop = db.shops.find(s => s.id === Number(shopId));
  if (!shop) {
    return error(res, '店铺不存在', 404);
  }
  
  const orderItems: Omit<OrderItem, 'id' | 'orderId'>[] = [];
  let totalAmount = 0;
  
  for (const item of items) {
    const dish = db.dishes.find(d => d.id === item.dishId);
    if (!dish) {
      return error(res, `菜品ID ${item.dishId} 不存在`);
    }
    if (dish.status !== 'available') {
      return error(res, `菜品 ${dish.name} 已售罄`);
    }
    
    const subtotal = dish.price * item.quantity;
    totalAmount += subtotal;
    
    orderItems.push({
      dishId: dish.id,
      quantity: item.quantity,
      unitPrice: dish.price,
      subtotal,
      dishName: dish.name,
    });
  }
  
  const now = new Date();
  const prepareTime = Math.floor(Math.random() * 10) + 5;
  const readyAt = new Date(now.getTime() + prepareTime * 60000);
  const pickupDeadline = new Date(readyAt.getTime() + db.systemConfig.orderPickupTimeout * 1000);
  
  const order: Order = {
    id: db.orders.length + 1,
    orderNo: db.generateOrderNo(),
    shopId: Number(shopId),
    userId: Number(req.user?.id),
    totalAmount: Number(totalAmount.toFixed(2)),
    status: 'preparing',
    takeaway: takeaway || false,
    createdAt: now.toISOString(),
    readyAt: readyAt.toISOString(),
    pickupDeadline: pickupDeadline.toISOString(),
    shopName: shop.name,
  };
  
  db.orders.unshift(order);
  
  orderItems.forEach((item, index) => {
    db.orderItems.push({
      ...item,
      id: db.orderItems.length + 1,
      orderId: order.id,
    });
    
    const dish = db.dishes.find(d => d.id === item.dishId);
    if (dish) {
      dish.salesCount += item.quantity;
    }
  });
  
  order.items = db.orderItems.filter(i => i.orderId === order.id);
  
  return success(res, {
    order,
    prepareTime,
  }, '下单成功');
};

export const getOrders = (req: AuthRequest, res: Response) => {
  const { status, shopId, page = 1, pageSize = 20 } = req.query;
  
  let orders = [...db.orders];
  
  if (req.user?.role === 'merchant' && req.user.shopId) {
    orders = orders.filter(o => o.shopId === req.user!.shopId);
  } else if (shopId) {
    orders = orders.filter(o => o.shopId === Number(shopId));
  }
  
  if (status) {
    orders = orders.filter(o => o.status === status);
  }
  
  orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  
  const total = orders.length;
  const start = (Number(page) - 1) * Number(pageSize);
  const list = orders.slice(start, start + Number(pageSize)).map(order => ({
    ...order,
    items: db.orderItems.filter(i => i.orderId === order.id),
  }));
  
  return success(res, {
    list,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
  });
};

export const pickupOrder = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  
  const order = db.orders.find(o => o.id === Number(id));
  if (!order) {
    return error(res, '订单不存在', 404);
  }
  
  if (order.status !== 'ready' && order.status !== 'preparing') {
    return error(res, '订单状态不允许取餐');
  }
  
  order.status = 'completed';
  order.pickedUpAt = db.now();
  
  order.items = db.orderItems.filter(i => i.orderId === order.id);
  
  return success(res, { order }, '取餐确认成功');
};

export const cancelOrder = (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { reason } = req.body;
  
  const order = db.orders.find(o => o.id === Number(id));
  if (!order) {
    return error(res, '订单不存在', 404);
  }
  
  if (order.status === 'completed' || order.status === 'cancelled' || order.status === 'expired') {
    return error(res, '订单无法取消');
  }
  
  order.status = 'cancelled';
  order.cancelReason = reason || '用户取消';
  
  order.items = db.orderItems.filter(i => i.orderId === order.id);
  
  return success(res, { order }, '订单已取消');
};

export const getSalesStatistics = (req: AuthRequest, res: Response) => {
  const { dateRange, shopId } = req.query;
  
  let shopFilter = Number(shopId) || undefined;
  if (req.user?.role === 'merchant' && req.user.shopId) {
    shopFilter = req.user.shopId;
  }
  
  let orders = db.orders.filter(o => o.status === 'completed');
  
  if (shopFilter) {
    orders = orders.filter(o => o.shopId === shopFilter);
  }
  
  const categories = [...new Set(db.dishes.map(d => d.category))];
  const statistics: SalesStat[] = categories.map(cat => {
    const items = db.orderItems.filter(item => {
      const dish = db.dishes.find(d => d.id === item.dishId);
      return dish?.category === cat;
    });
    
    return {
      date: new Date().toISOString().split('T')[0],
      category: cat || '其他',
      amount: items.reduce((sum, i) => sum + i.subtotal, 0),
      orderCount: items.length,
    };
  });
  
  let dishes = [...db.dishes];
  if (shopFilter) {
    dishes = dishes.filter(d => d.shopId === shopFilter);
  }
  const topDishes = dishes.sort((a, b) => b.salesCount - a.salesCount).slice(0, 10);
  
  return success(res, { statistics, topDishes });
};
