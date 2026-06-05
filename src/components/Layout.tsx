import { useState, useEffect, ReactNode } from 'react';
import { Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import {
  LayoutDashboard,
  Car,
  Zap,
  Coffee,
  Bath,
  Wrench,
  BarChart3,
  Shield,
  Menu,
  X,
  ChevronRight,
  LogOut,
  User,
  Settings,
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

interface MenuItem {
  path: string;
  label: string;
  icon: ReactNode;
  roles: string[];
}

const menuItems: MenuItem[] = [
  {
    path: '/dashboard',
    label: '首页大屏',
    icon: <LayoutDashboard className="w-5 h-5" />,
    roles: ['admin', 'manager', 'inspector', 'merchant'],
  },
  {
    path: '/vehicles',
    label: '车辆管理',
    icon: <Car className="w-5 h-5" />,
    roles: ['admin', 'manager'],
  },
  {
    path: '/energy',
    label: '能源服务',
    icon: <Zap className="w-5 h-5" />,
    roles: ['admin', 'manager', 'inspector', 'merchant'],
  },
  {
    path: '/catering',
    label: '餐饮服务',
    icon: <Coffee className="w-5 h-5" />,
    roles: ['admin', 'manager', 'merchant'],
  },
  {
    path: '/restrooms',
    label: '卫生间管理',
    icon: <Bath className="w-5 h-5" />,
    roles: ['admin', 'manager', 'inspector'],
  },
  {
    path: '/inspection',
    label: '设备巡检',
    icon: <Wrench className="w-5 h-5" />,
    roles: ['admin', 'manager', 'inspector'],
  },
  {
    path: '/analytics',
    label: '数据分析',
    icon: <BarChart3 className="w-5 h-5" />,
    roles: ['admin', 'manager'],
  },
  {
    path: '/permissions',
    label: '权限管理',
    icon: <Shield className="w-5 h-5" />,
    roles: ['admin'],
  },
];

const Layout = ({ children }: LayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const { user, isAuthenticated, logout, hasPermission } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.user-menu')) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const filteredMenu = menuItems.filter((item) => hasPermission(item.roles as any));

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      admin: '系统管理员',
      manager: '区域经理',
      inspector: '巡查员',
      merchant: '商户',
    };
    return labels[role] || role;
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'w-64' : 'w-20'
        } bg-primary-800 transition-all duration-300 flex flex-col min-h-screen`}
      >
        <div className="p-4 flex items-center justify-between border-b border-primary-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-accent-300 rounded-lg flex items-center justify-center flex-shrink-0">
              <Shield className="w-5 h-5 text-primary-800" />
            </div>
            {sidebarOpen && (
              <div>
                <h1 className="text-white font-bold text-lg leading-tight">智慧服务区</h1>
                <p className="text-primary-300 text-xs">智慧管理平台</p>
              </div>
            )}
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-primary-300 hover:text-white p-1"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <nav className="flex-1 py-4">
          {filteredMenu.map((item) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-4 py-3 transition-colors ${
                location.pathname === item.path
                  ? 'bg-primary-600 text-white border-l-4 border-accent-300'
                  : 'text-primary-200 hover:bg-primary-700 hover:text-white border-l-4 border-transparent'
              }`}
            >
              {item.icon}
              {sidebarOpen && <span>{item.label}</span>}
              {sidebarOpen && location.pathname === item.path && (
                <ChevronRight className="w-4 h-4 ml-auto" />
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-primary-700">
          {sidebarOpen ? (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-medium truncate">{user?.realName}</p>
                <p className="text-primary-300 text-xs truncate">{getRoleLabel(user?.role || '')}</p>
              </div>
            </div>
          ) : (
            <div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center mx-auto">
              <User className="w-5 h-5 text-white" />
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Header */}
        <header className="bg-white shadow-sm h-16 flex items-center justify-between px-6">
          <div>
            <h2 className="text-xl font-semibold text-gray-800">
              {filteredMenu.find((m) => m.path === location.pathname)?.label || '智慧服务区'}
            </h2>
            <p className="text-sm text-gray-500">
              {new Date().toLocaleDateString('zh-CN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                weekday: 'long',
              })}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-gray-800">{user?.realName}</p>
              <p className="text-xs text-gray-500">{getRoleLabel(user?.role || '')}</p>
            </div>

            <div className="relative user-menu">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center hover:bg-primary-200 transition"
              >
                <User className="w-5 h-5 text-primary-600" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-200 py-2 z-50">
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate('/profile');
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                  >
                    <Settings className="w-4 h-4" />
                    个人设置
                  </button>
                  <hr className="my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    退出登录
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
};

export default Layout;
