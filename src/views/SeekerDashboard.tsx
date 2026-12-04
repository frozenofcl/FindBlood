import React, { useState, useEffect, useCallback } from 'react';
import { PlusCircle, CheckCircle2, UserCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import type { BloodRequest, RequestStatus } from '../types';
import { api } from '../services/api';

interface SeekerDashboardProps {
  onNavigate: (view: string) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

export const SeekerDashboard: React.FC<SeekerDashboardProps> = ({ onNavigate, onOpenAuth }) => {
  const { user } = useAuth();
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadSeekerRequests = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.requests.getMyRequests();
      setRequests(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load your requests.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      void loadSeekerRequests();
    }
  }, [user, loadSeekerRequests]);

  const handleUpdateStatus = async (requestId: number, newStatus: RequestStatus) => {
    setErrorMsg(null);
    try {
      await api.requests.updateStatus(requestId, newStatus);
      await loadSeekerRequests();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update request status.');
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-4 px-4">
        <h2 className="text-2xl font-black text-slate-900 font-display">Seeker Dashboard</h2>
        <p className="text-xs text-slate-500">Log in to track your submitted blood requests and donor responses.</p>
        <button onClick={() => onOpenAuth('login')} className="px-6 py-3 bg-blood-600 text-white font-extrabold text-xs rounded-2xl shadow-md">
          Log In
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="bg-slate-900 text-white p-8 rounded-3xl shadow-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blood-600/10 blur-[80px] rounded-full pointer-events-none"></div>

        <div className="relative z-10">
          <h1 className="text-2xl font-black font-display">Blood Seeker Dashboard</h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">Track active requests, monitor live donor responses, and update request statuses.</p>
        </div>
        <button
          onClick={() => onNavigate('create-request')}
          className="relative z-10 px-5 py-3 bg-blood-600 hover:bg-blood-500 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-blood-600/30 flex items-center gap-2 transition-all"
        >
          <PlusCircle className="w-4 h-4" /> Create New Request
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-base font-extrabold text-slate-900 font-display">Your Active Requests ({requests.length})</h2>

        {isLoading ? (
          <p className="text-xs text-slate-400 font-semibold">Loading your requests...</p>
        ) : requests.length === 0 ? (
          <div className="p-10 bg-white rounded-3xl border border-slate-200/90 text-center space-y-3 shadow-xs">
            <p className="text-xs font-bold text-slate-600">You haven't posted any blood requests yet.</p>
            <button onClick={() => onNavigate('create-request')} className="px-5 py-2.5 bg-blood-600 text-white font-extrabold text-xs rounded-xl shadow-xs">
              Create Request Now
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {requests.map((req) => (
              <div key={req.id} className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-xs space-y-6">
                {/* Request Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-blood-100 text-blood-700 font-black text-xl flex items-center justify-center font-display shadow-2xs">
                      {req.blood_group}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{req.patient_name}</h3>
                      <p className="text-xs text-slate-500 font-medium">{req.units_required} unit(s) needed at {req.hospital_name}, {req.district_name || 'Tamil Nadu'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                        req.status === 'SEARCHING'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : req.status === 'DONOR_CONTACTED'
                          ? 'bg-blue-50 text-blue-800 border border-blue-200'
                          : req.status === 'FULFILLED'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {req.status_display}
                    </span>
                  </div>
                </div>

                {/* Donor Responses List */}
                <div className="space-y-3">
                  <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    Donor Responses ({req.responses ? req.responses.length : 0})
                  </h4>

                  {!req.responses || req.responses.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No donors responded to this request yet. We are actively notifying compatible donors in {req.district_name || 'your district'}.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {req.responses.map((resp) => (
                        <div key={resp.id} className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200/80 flex justify-between items-center text-xs">
                          <div>
                            <p className="font-bold text-slate-900">{resp.donor_name} ({resp.donor_blood_group})</p>
                            <p className="text-emerald-700 text-[11px] font-semibold">
                              {resp.response_type === 'CAN_HELP' ? (resp.message || '"I can help with donation"') : 'Currently not available'}
                            </p>
                          </div>
                          <span className={`px-3 py-1 text-white rounded-lg font-bold text-[11px] ${resp.response_type === 'CAN_HELP' ? 'bg-emerald-600' : 'bg-slate-500'}`}>
                            {resp.response_type === 'CAN_HELP' ? 'Can Help' : 'Unavailable'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions Footer */}
                <div className="pt-4 border-t border-slate-100 flex flex-wrap justify-between items-center gap-2">
                  <div className="text-[11px] text-slate-400 font-medium">
                    Created on {new Date(req.created_at).toLocaleDateString()}
                  </div>

                  <div className="flex gap-2">
                    {req.status !== 'FULFILLED' && (
                      <button
                        onClick={() => handleUpdateStatus(req.id, 'FULFILLED')}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl flex items-center gap-1 shadow-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Fulfilled
                      </button>
                    )}
                    {req.status !== 'CANCELLED' && (
                      <button
                        onClick={() => handleUpdateStatus(req.id, 'CANCELLED')}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-xl"
                      >
                        Cancel Request
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
