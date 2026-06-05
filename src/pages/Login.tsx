import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { Car, Zap, Coffee, Bath, Wrench, BarChart3, Shield } from 'lucide-react';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((state) => state.login);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    const success = await login(username, password);
    setLoading(false);
    
    if (success) {
      navigate('/dashboard');
    } else {
      setError('用户名或密码错误');
    }
  };

  const quickLogin = (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-900 via-primary-800 to-primary-600 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl flex">
        <div className="hidden lg:flex lg:w-1/2 bg-primary-700/30 backdrop-blur-sm rounded-l-2xl p-12 flex-col justify-between border border-primary-500/20">
          <div>
            <div className="flex items-center gap-3 mb-8">
              <div className="w-16 h-16 bg-accent-300 rounded-xl flex items-center justify-center">
                <Shield className="w-8 h-8 text-primary-800" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">智慧服务区</h1>
                <p className="text-primary-200 text-sm">Smart Service Area</p>
              </div>
            </div>
            <h2 className="text-4xl font-bold text-white mb-4">
              高速公路服务区<br />智慧管理与服务平台
            </h2>
            <p className="text-primary-200 text-lg">
              智能识别 · 实时监控 · 数据分析 · 高效运营
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-white/10 rounded-lg flex items-center justify-center mx-auto mb-2">
                <Car className="w-6 h-6 text-accent-300" />
              </div>
              <span className="text-white text-xs">车辆管理</span>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-white/10 rounded-lg flex items-center justify-center mx-auto mb-2">
                <Zap className="w-6 h-6 text-accent-300" />
              </div>
              <span className="text-white text-xs">能源服务</span>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-white/10 rounded-lg flex items-center justify-center mx-auto mb-2">
                <Coffee className="w-6 h-6 text-accent-300" />
              </div>
              <span className="text-white text-xs">餐饮服务</span>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-white/10 rounded-lg flex items-center justify-center mx-auto mb-2">
                <Bath className="w-6 h-6 text-accent-300" />
              </div>
              <span className="text-white text-xs">卫生间管理</span>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-white/10 rounded-lg flex items-center justify-center mx-auto mb-2">
                <Wrench className="w-6 h-6 text-accent-300" />
              </div>
              <span className="text-white text-xs">设备巡检</span>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-white/10 rounded-lg flex items-center justify-center mx-auto mb-2">
                <BarChart3 className="w-6 h-6 text-accent-300" />
              </div>
              <span className="text-white text-xs">数据分析</span>
            </div>
          </div>
        </div>

        <div className="w-full lg:w-1/2 bg-white rounded-r-2xl p-12 shadow-2xl">
          <div className="lg:hidden mb-8 text-center">
            <h1 className="text-2xl font-bold text-primary-800">智慧服务区</h1>
            <p className="text-gray-500 text-sm">智慧管理与服务平台</p>
          </div>

          <h2 className="text-2xl font-bold text-gray-800 mb-2">欢迎登录</h2>
          <p className="text-gray-500 mb-8">请输入您的账号信息</p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                用户名
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition"
                placeholder="请输入用户名"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                密码
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition"
                placeholder="请输入密码"
                required
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 text-red-600 rounded-xl text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? '登录中...' : '登 录'}
            </button>
          </form>

          <div className="mt-8">
            <p className="text-sm text-gray-500 mb-3">快速登录（演示账号）：</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => quickLogin('admin', 'admin')}
                className="px-3 py-2 text-xs bg-gray-100 hover:bg-gray-200 rounded-lg transition text-gray-700"
              >
                管理员 admin/admin
              </button>
              <button
                onClick={() => quickLogin('manager1', '123456')}
                className="px-3 py-2 text-xs bg-gray-100 hover:bg-gray-200 rounded-lg transition text-gray-700"
              >
                区域经理 manager1/123456
              </button>
              <button
                onClick={() => quickLogin('inspector1', '123456')}
                className="px-3 py-2 text-xs bg-gray-100 hover:bg-gray-200 rounded-lg transition text-gray-700"
              >
                巡查员 inspector1/123456
              </button>
              <button
                onClick={() => quickLogin('merchant1', '123456')}
                className="px-3 py-2 text-xs bg-gray-100 hover:bg-gray-200 rounded-lg transition text-gray-700"
              >
                商户 merchant1/123456
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
