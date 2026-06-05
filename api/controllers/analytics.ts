import { Response } from 'express';
import * as XLSX from 'xlsx';
import { AuthRequest, success, error } from '../middleware/auth';
import { db } from '../data/database';
import { generateDashboardData } from '../services/WebSocketService';
import type { OperationSummary, ChartData, OperationDetail, MonthlyReport, ExportFilters } from '../../shared/types';

export const getDashboardRealtime = (_req: AuthRequest, res: Response) => {
  const data = generateDashboardData();
  return success(res, data);
};

export const getOperationData = (req: AuthRequest, res: Response) => {
  const { dateRange, businessType, serviceAreaId } = req.query;
  
  const summary: OperationSummary = {
    totalVehicles: db.vehicleEntries.length,
    totalRevenue: db.orders.filter(o => o.status === 'completed').reduce((sum, o) => sum + o.totalAmount, 0),
    avgStayTime: 45,
    satisfactionRate: 95.2,
    chargerUtilization: Math.round(((db.chargers.filter(c => c.status === 'charging' || c.status === 'reserved').length) / db.chargers.length) * 100),
    restroomCleanliness: 92,
  };
  
  const charts: ChartData[] = [
    {
      name: '车流量趋势',
      type: 'line',
      data: Array.from({ length: 7 }, (_, i) => ({
        name: `${i + 1}日`,
        value: Math.floor(Math.random() * 500) + 200,
      })),
    },
    {
      name: '营收分布',
      type: 'pie',
      data: [
        { name: '餐饮', value: Math.floor(Math.random() * 50000) + 20000 },
        { name: '零售', value: Math.floor(Math.random() * 30000) + 10000 },
        { name: '能源', value: Math.floor(Math.random() * 40000) + 15000 },
        { name: '其他', value: Math.floor(Math.random() * 10000) + 5000 },
      ],
    },
    {
      name: '各业态营收对比',
      type: 'bar',
      data: Array.from({ length: 7 }, (_, i) => ({
        name: `${i + 1}日`,
        value: Math.floor(Math.random() * 20000) + 5000,
      })),
    },
  ];
  
  const details: OperationDetail[] = Array.from({ length: 30 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - 30 + i);
    return {
      date: date.toISOString().split('T')[0],
      vehicleCount: Math.floor(Math.random() * 500) + 200,
      revenue: Math.floor(Math.random() * 50000) + 10000,
      chargerUsage: Math.floor(Math.random() * 50) + 30,
      restroomUsage: Math.floor(Math.random() * 200) + 100,
    };
  });
  
  return success(res, { summary, charts, details });
};

export const generateMonthlyReport = (req: AuthRequest, res: Response) => {
  const { year, month, serviceAreaId } = req.body;
  
  if (!year || !month) {
    return error(res, '年份和月份不能为空');
  }
  
  const period = `${year}年${month}月`;
  
  const summary: OperationSummary = {
    totalVehicles: Math.floor(Math.random() * 15000) + 10000,
    totalRevenue: Math.floor(Math.random() * 1500000) + 500000,
    avgStayTime: Math.floor(Math.random() * 30) + 30,
    satisfactionRate: Math.round((Math.random() * 10 + 90) * 10) / 10,
    chargerUtilization: Math.floor(Math.random() * 30) + 50,
    restroomCleanliness: Math.floor(Math.random() * 10) + 85,
  };
  
  const charts: ChartData[] = [
    {
      name: '月度车流量',
      type: 'line',
      data: Array.from({ length: 30 }, (_, i) => ({
        name: `${i + 1}日`,
        value: Math.floor(Math.random() * 500) + 200,
      })),
    },
    {
      name: '月度营收',
      type: 'bar',
      data: Array.from({ length: 30 }, (_, i) => ({
        name: `${i + 1}日`,
        value: Math.floor(Math.random() * 50000) + 10000,
      })),
    },
    {
      name: '业态占比',
      type: 'pie',
      data: [
        { name: '餐饮', value: 45 },
        { name: '零售', value: 25 },
        { name: '能源', value: 20 },
        { name: '其他', value: 10 },
      ],
    },
  ];
  
  const details: OperationDetail[] = Array.from({ length: 30 }, (_, i) => {
    const date = new Date(year, month - 1, i + 1);
    return {
      date: date.toISOString().split('T')[0],
      vehicleCount: Math.floor(Math.random() * 500) + 200,
      revenue: Math.floor(Math.random() * 50000) + 10000,
      chargerUsage: Math.floor(Math.random() * 50) + 30,
      restroomUsage: Math.floor(Math.random() * 200) + 100,
    };
  });
  
  const report: MonthlyReport = {
    period,
    summary,
    charts,
    details,
    generatedAt: new Date().toISOString(),
  };
  
  return success(res, {
    report,
    downloadUrl: `/api/analytics/download-report/${year}-${month}`,
  }, '月度报告生成成功');
};

export const exportData = (req: AuthRequest, res: Response) => {
  const { type = 'excel', filters } = req.body;
  
  if (!filters) {
    return error(res, '筛选条件不能为空');
  }
  
  let exportData: Record<string, unknown>[] = [];
  let filename = '';
  
  const dataType = (filters as ExportFilters).dataType;
  
  switch (dataType) {
    case 'vehicle':
      exportData = db.vehicleEntries.map(v => ({
        车牌号: v.plateNumber,
        车型: v.vehicleType,
        入场时间: v.entryTime,
        出场时间: v.exitTime || '未出场',
      }));
      filename = `车辆数据_${new Date().toISOString().split('T')[0]}`;
      break;
      
    case 'order':
      exportData = db.orders.map(o => ({
        订单号: o.orderNo,
        店铺: o.shopName,
        金额: o.totalAmount,
        状态: o.status,
        下单时间: o.createdAt,
      }));
      filename = `订单数据_${new Date().toISOString().split('T')[0]}`;
      break;
      
    case 'revenue':
      exportData = db.shops.map(shop => {
        const shopOrders = db.orders.filter(o => o.shopId === shop.id && o.status === 'completed');
        return {
          店铺名称: shop.name,
          业态: shop.category,
          订单数: shopOrders.length,
          营收总额: shopOrders.reduce((sum, o) => sum + o.totalAmount, 0),
        };
      });
      filename = `营收数据_${new Date().toISOString().split('T')[0]}`;
      break;
      
    case 'inspection':
      exportData = db.inspectionTasks.map(t => ({
        设备名称: t.deviceName,
        设备类型: t.deviceType,
        位置: t.location,
        巡检日期: t.scheduledDate,
        状态: t.status,
        巡检员: t.inspectorName,
      }));
      filename = `巡检数据_${new Date().toISOString().split('T')[0]}`;
      break;
      
    default:
      return error(res, '不支持的数据类型');
  }
  
  if (type === 'excel') {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(exportData);
    XLSX.utils.book_append_sheet(wb, ws, '数据');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
    
    return success(res, {
      downloadUrl: `/api/analytics/download/${filename}.xlsx`,
      filename: `${filename}.xlsx`,
      data: buffer.toString('base64'),
    }, 'Excel导出成功');
  } else if (type === 'pdf') {
    return success(res, {
      downloadUrl: `/api/analytics/download/${filename}.pdf`,
      filename: `${filename}.pdf`,
    }, 'PDF导出成功');
  }
  
  return error(res, '不支持的导出类型');
};
