import React, { useState } from 'react';
import { Heart, Bell, AlertTriangle, User as UserIcon, LogOut, Menu, X, PlusCircle, Search, ChevronDown, Shield, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { createSpaLinkHandler, getRouteHref } from '../seo/routeMeta';

interface NavbarProps {
  currentView: string;
  onNavigate: (view: string, params?: Record<string, unknown>) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onOpenEmergency: () => void;
  onToggleNotifications: () => void;
  unreadCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  onOpenAuth,
  onOpenEmergency,
  onToggleNotifications,
  unreadCount,
}) => {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const getDashboardView = () => {
    if (!user) return 'find-blood';
    switch (user.role) {
      case 'DONOR': return 'donor-dashboard';
      case 'SEEKER': return 'seeker-dashboard';
      case 'HOSPITAL':
      case 'BLOOD_BANK': return 'hospital-dashboard';
      case 'ADMIN': return 'admin-dashboard';
      default: return 'find-blood';
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-slate-200/80 shadow-sm transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20 items-center">
          
          {/* Brand Logo */}
          <a
            href={getRouteHref('landing')}
            onClick={createSpaLinkHandler('landing', onNavigate)}
            className="flex items-center gap-3.5 cursor-pointer group select-none"
          >
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blood-800 via-blood-600 to-rose-500 flex items-center justify-center text-white shadow-lg shadow-blood-600/30 transition-all duration-300">
              <Heart className="w-6 h-6 fill-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-2xl tracking-tight text-slate-900 font-display">Find<span className="text-blood-600">Blood</span></span>
                <span className="bg-blood-50 text-blood-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-blood-200/60 uppercase tracking-wider flex items-center gap-1 shadow-2xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-blood-600"></span>
                  Tamil Nadu
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium tracking-wide hidden sm:block">Real-time Blood Availability & Emergency Network</p>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1 bg-slate-100/70 p-1.5 rounded-2xl border border-slate-200/50">
            <a
              href={getRouteHref('landing')}
              onClick={createSpaLinkHandler('landing', onNavigate)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                currentView === 'landing' 
                  ? 'bg-white text-blood-700 shadow-sm font-extrabold' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              Home
            </a>
            
            <a
              href={getRouteHref('find-blood')}
              onClick={createSpaLinkHandler('find-blood', onNavigate)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                currentView === 'find-blood' 
                  ? 'bg-white text-blood-700 shadow-sm font-extrabold' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              Find Blood
            </a>

            <a
              href={getRouteHref('create-request')}
              onClick={createSpaLinkHandler('create-request', onNavigate)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                currentView === 'create-request' 
                  ? 'bg-white text-blood-700 shadow-sm font-extrabold' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Request Blood
            </a>
            
            {user && (
              <a
                href={getRouteHref(getDashboardView())}
                onClick={createSpaLinkHandler(getDashboardView(), onNavigate)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  currentView.includes('dashboard') 
                    ? 'bg-blood-600 text-white shadow-sm font-extrabold' 
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Dashboard
              </a>
            )}
          </nav>

          {/* Right Action Controls */}
          <div className="hidden md:flex items-center gap-3">
            
            {/* Urgent Emergency Quick Trigger */}
            <button
              onClick={onOpenEmergency}
              className="flex items-center gap-2 bg-gradient-to-r from-red-600 via-blood-600 to-rose-700 hover:from-red-700 hover:to-rose-800 text-white font-extrabold text-xs uppercase tracking-wider px-4 py-2.5 rounded-full shadow-md shadow-blood-600/30 transition-all border border-red-400/30"
            >
              <AlertTriangle className="w-4 h-4 text-amber-300" />
              <span>Urgent Request</span>
            </button>

            {/* Notification Bell */}
            {user && (
              <button
                onClick={onToggleNotifications}
                className="relative p-2.5 text-slate-600 hover:text-blood-600 hover:bg-blood-50/70 rounded-full transition-all border border-transparent hover:border-blood-200/50"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 bg-blood-600 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            )}

            {/* User Account Controls */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2.5 p-1.5 pr-3 rounded-full border border-slate-200 hover:border-blood-300 bg-white hover:bg-slate-50 transition-all shadow-2xs"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blood-700 to-blood-500 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                    {user.first_name ? user.first_name[0].toUpperCase() : user.username[0].toUpperCase()}
                  </div>
                  <div className="text-left hidden lg:block">
                    <p className="text-xs font-extrabold text-slate-900 max-w-[110px] truncate">{user.first_name || user.username}</p>
                    <p className="text-[10px] text-blood-600 font-bold uppercase tracking-wider">{user.role_display}</p>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {userDropdownOpen && (
                  <div 
                    className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-200/80 py-2 z-50"
                    onMouseLeave={() => setUserDropdownOpen(false)}
                  >
                    <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50 rounded-t-2xl">
                      <p className="text-xs font-bold text-slate-900">{user.first_name} {user.last_name}</p>
                      <p className="text-[11px] text-slate-500 font-medium truncate">{user.email}</p>
                      <div className="mt-2 flex items-center gap-1.5">
                        <span className="text-[10px] font-extrabold px-2.5 py-0.5 bg-blood-100 text-blood-700 rounded-full uppercase border border-blood-200">
                          {user.role_display}
                        </span>
                      </div>
                    </div>

                    <div className="p-1">
                      <button
                        onClick={() => {
                          onNavigate(getDashboardView());
                          setUserDropdownOpen(false);
                        }}
                        className="w-full text-left px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-blood-50 hover:text-blood-700 rounded-xl flex items-center gap-2.5 transition-colors"
                      >
                        <UserIcon className="w-4 h-4 text-blood-600" />
                        My Dashboard
                      </button>

                      <button
                        onClick={() => {
                          logout();
                          setUserDropdownOpen(false);
                          onNavigate('landing');
                        }}
                        className="w-full text-left px-3 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl flex items-center gap-2.5 transition-colors mt-0.5"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenAuth('login')}
                  className="px-4 py-2 text-xs font-bold text-slate-700 hover:text-blood-600 transition-colors"
                >
                  Log In
                </button>
                <button
                  onClick={() => onOpenAuth('register')}
                  className="bg-blood-600 hover:bg-blood-700 text-white font-extrabold text-xs px-5 py-2.5 rounded-full shadow-md shadow-blood-600/20 transition-all flex items-center gap-1.5"
                >
                  <Shield className="w-3.5 h-3.5 text-blood-200" />
                  Become Donor / Register
                </button>
              </div>
            )}
          </div>

          {/* Mobile menu hamburger */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={onOpenEmergency}
              className="bg-blood-600 text-white text-[11px] font-bold px-3 py-2 rounded-full shadow-sm flex items-center gap-1.5"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
              Emergency
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-600 hover:text-slate-900 focus:outline-none rounded-xl border border-slate-200"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-4 pt-3 pb-6 space-y-3 animate-in fade-in">
          <a
            href={getRouteHref('landing')}
            onClick={createSpaLinkHandler('landing', onNavigate, undefined, () => setMobileMenuOpen(false))}
            className="block w-full text-left font-bold text-slate-800 py-2.5 border-b border-slate-100"
          >
            Home
          </a>
          <a
            href={getRouteHref('find-blood')}
            onClick={createSpaLinkHandler('find-blood', onNavigate, undefined, () => setMobileMenuOpen(false))}
            className="block w-full text-left font-bold text-slate-800 py-2.5 border-b border-slate-100"
          >
            Find Blood
          </a>
          <a
            href={getRouteHref('create-request')}
            onClick={createSpaLinkHandler('create-request', onNavigate, undefined, () => setMobileMenuOpen(false))}
            className="block w-full text-left font-bold text-slate-800 py-2.5 border-b border-slate-100"
          >
            Request Blood
          </a>
          {user ? (
            <>
              <a
                href={getRouteHref(getDashboardView())}
                onClick={createSpaLinkHandler(getDashboardView(), onNavigate, undefined, () => setMobileMenuOpen(false))}
                className="block w-full text-left font-extrabold text-blood-600 py-2.5 border-b border-slate-100"
              >
                Dashboard ({user.role_display})
              </a>
              <button
                onClick={() => { logout(); setMobileMenuOpen(false); }}
                className="block w-full text-left font-bold text-rose-600 py-2.5"
              >
                Sign Out
              </button>
            </>
          ) : (
            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={() => { onOpenAuth('login'); setMobileMenuOpen(false); }}
                className="w-full py-3 text-center font-extrabold text-slate-800 bg-slate-100 rounded-xl text-xs"
              >
                Log In
              </button>
              <button
                onClick={() => { onOpenAuth('register'); setMobileMenuOpen(false); }}
                className="w-full py-3 text-center font-extrabold text-white bg-blood-600 rounded-xl text-xs shadow-md"
              >
                Register as Donor
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
