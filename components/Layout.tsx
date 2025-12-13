
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Home, ClipboardList, User, Bell, LogOut } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Button } from './UIComponents';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, logout } = useApp();

  // Hide layout on login page
  if (location.pathname === '/login') return <>{children}</>;

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Top Bar */}
      <header className="bg-white px-4 py-3 shadow-sm sticky top-0 z-30 flex items-center justify-between">
        <div className="flex flex-col">
           <h1 className="text-lg font-bold text-slate-800">FactoryFlow</h1>
           <span className="text-xs text-slate-500">{currentUser?.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <button className="relative p-2 rounded-full hover:bg-slate-100 text-slate-600">
            <Bell size={20} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
          </button>
          <Button size="sm" variant="outline" className="px-2 py-1 text-xs" onClick={() => { logout(); navigate('/login'); }}>
            <LogOut size={14} className="mr-1" /> 退出
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-2 pb-safe flex justify-between items-center z-40">
        <button 
          onClick={() => navigate('/')} 
          className={`flex flex-col items-center p-2 rounded-lg transition-colors ${isActive('/') ? 'text-primary' : 'text-slate-400'}`}
        >
          <Home size={24} strokeWidth={isActive('/') ? 2.5 : 2} />
          <span className="text-[10px] mt-1 font-medium">首页</span>
        </button>

        <button 
          onClick={() => navigate('/orders')} 
          className={`flex flex-col items-center p-2 rounded-lg transition-colors ${isActive('/orders') ? 'text-primary' : 'text-slate-400'}`}
        >
          <ClipboardList size={24} strokeWidth={isActive('/orders') ? 2.5 : 2} />
          <span className="text-[10px] mt-1 font-medium">工单</span>
        </button>

        <button 
          onClick={() => navigate('/profile')} 
          className={`flex flex-col items-center p-2 rounded-lg transition-colors ${isActive('/profile') ? 'text-primary' : 'text-slate-400'}`}
        >
          <User size={24} strokeWidth={isActive('/profile') ? 2.5 : 2} />
          <span className="text-[10px] mt-1 font-medium">我的</span>
        </button>
      </nav>
    </div>
  );
};

export default Layout;
