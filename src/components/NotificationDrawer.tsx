import React from 'react';
import { X, Bell, CheckCircle2, AlertTriangle, ExternalLink } from 'lucide-react';
import { BloodDropIcon } from './BloodDropIcon';
import type { NotificationItem } from '../types';
import { api } from '../services/api';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onRefresh: () => void;
  onNavigate: (view: string) => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  isOpen,
  onClose,
  notifications,
  onRefresh,
  onNavigate
}) => {
  if (!isOpen) return null;

  const handleMarkRead = async (id: number) => {
    try {
      await api.notifications.markRead(id);
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.notifications.markAllRead();
      onRefresh();
    } catch (err) {
      console.error(err);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'MATCH_FOUND':
      case 'EMERGENCY_ALERT':
        return <AlertTriangle className="w-5 h-5 text-blood-600" />;
      case 'RESPONSE_RECEIVED':
        return <CheckCircle2 className="w-5 h-5 text-emerald-600" />;
      default:
        return <BloodDropIcon variant="gradient" className="w-5 h-5" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/60 backdrop-blur-md animate-in fade-in">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col border-l border-slate-200/90">
          
          {/* Header */}
          <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blood-100 text-blood-600 flex items-center justify-center font-bold">
                <Bell className="w-4 h-4" />
              </div>
              <h3 className="font-extrabold text-slate-900 text-base font-display">Notifications</h3>
            </div>
            <div className="flex items-center gap-2">
              {notifications.some(n => !n.is_read) && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-xs font-extrabold text-blood-600 hover:text-blood-700 bg-blood-50 hover:bg-blood-100 px-3 py-1.5 rounded-xl transition-colors border border-blood-200/50"
                >
                  Mark all read
                </button>
              )}
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-200/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {notifications.length === 0 ? (
              <div className="text-center py-20 text-slate-400 space-y-3">
                <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                  <Bell className="w-6 h-6 opacity-40" />
                </div>
                <p className="text-xs font-bold text-slate-700">No active notifications</p>
                <p className="text-[11px] text-slate-400 max-w-xs mx-auto">Alerts regarding blood matches, emergency requests, and donor responses will appear here.</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-4 rounded-2xl border transition-all ${
                    notif.is_read
                      ? 'bg-slate-50/80 border-slate-200/80 opacity-75'
                      : 'bg-white border-blood-200 shadow-xs ring-1 ring-blood-500/10'
                  }`}
                >
                  <div className="flex gap-3">
                    <div className="mt-0.5">{getIcon(notif.notification_type)}</div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <h4 className="text-xs font-extrabold text-slate-900">{notif.title}</h4>
                        <span className="text-[10px] text-slate-400 font-bold">
                          {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{notif.message}</p>
                      
                      <div className="flex justify-between items-center mt-3 pt-2 border-t border-slate-100 text-[11px]">
                        {!notif.is_read && (
                          <button
                            onClick={() => handleMarkRead(notif.id)}
                            className="font-bold text-slate-500 hover:text-slate-800"
                          >
                            Dismiss
                          </button>
                        )}
                        {notif.link && (
                          <button
                            onClick={() => {
                              onClose();
                              const target = notif.link!.startsWith('/') ? notif.link!.slice(1) : notif.link!;
                              onNavigate(target || 'donor-dashboard');
                            }}
                            className="font-extrabold text-blood-600 hover:underline flex items-center gap-1 ml-auto"
                          >
                            View details <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
