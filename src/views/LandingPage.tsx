import React, { useState, useEffect } from 'react';
import { Heart, Search, UserPlus, AlertTriangle, Shield, MapPin, Bell, Building2, CheckCircle2, ArrowRight, Activity, Zap } from 'lucide-react';
import { BloodDropIcon } from '../components/BloodDropIcon';
import type { BloodGroupType, PublicStats } from '../types';
import { api } from '../services/api';
import { createSpaLinkHandler, getRouteHref } from '../seo/routeMeta';

interface LandingPageProps {
  onNavigate: (view: string, params?: Record<string, any>) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onOpenEmergency: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigate,
  onOpenAuth,
  onOpenEmergency
}) => {
  const [stats, setStats] = useState<{
    donors: number;
    activeRequests: number;
    connections: number;
    hospitals: number;
  }>({
    donors: 0,
    activeRequests: 0,
    connections: 0,
    hospitals: 0
  });

  useEffect(() => {
    api.analytics.getPublicStats()
      .then((data: PublicStats) => {
        if (data) {
          setStats({
            donors: data.total_donors ?? 0,
            activeRequests: data.active_requests ?? 0,
            connections: data.fulfilled_requests ?? 0,
            hospitals: (data.total_hospitals ?? 0) + (data.total_bloodbanks ?? 0)
          });
        }
      })
      .catch(() => {
        // Leave initial zeros if offline
      });
  }, []);

  const bloodGroups: BloodGroupType[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  return (
    <div className="space-y-24 pb-20 overflow-hidden">
      
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-slate-950 text-white pt-20 pb-28 rounded-b-[48px] shadow-2xl border-b border-blood-900/30">
        {/* Ambient Glowing Orbs Background */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-blood-600/20 blur-[140px] rounded-full pointer-events-none"></div>
        <div className="absolute top-1/3 right-10 w-[300px] h-[300px] bg-rose-600/15 blur-[100px] rounded-full pointer-events-none"></div>
        <div className="absolute bottom-10 left-10 w-[300px] h-[300px] bg-slate-800/40 blur-[100px] rounded-full pointer-events-none"></div>

        {/* Grid pattern overlay */}
        <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#EF4444_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none"></div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto space-y-8">
            
            {/* Live Status Pill */}
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-blood-950/80 border border-blood-500/40 text-blood-300 text-xs font-extrabold uppercase tracking-wider backdrop-blur-md shadow-lg shadow-blood-950/50">
              <span className="w-2.5 h-2.5 rounded-full bg-blood-500"></span>
              <span className="flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /> Real-Time Blood Dispatch Engine • Tamil Nadu</span>
            </div>

            {/* Main Headline */}
            <div className="space-y-4">
              <h1 className="text-5xl sm:text-7xl lg:text-8xl font-black tracking-tight font-display text-white leading-tight">
                Find<span className="text-transparent bg-clip-text bg-gradient-to-r from-blood-400 via-blood-500 to-rose-400">Blood</span>. Save Lives.
              </h1>

              <p className="text-xl sm:text-2xl text-slate-300 font-medium max-w-2xl mx-auto leading-relaxed">
                Tamil Nadu’s intelligent network connecting verified blood donors, patients, and hospital inventories in critical moments.
              </p>
            </div>

            {/* Main Call to Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <a
                href={getRouteHref('find-blood')}
                onClick={createSpaLinkHandler('find-blood', onNavigate)}
                className="w-full sm:w-auto px-9 py-4.5 bg-gradient-to-r from-blood-600 to-red-600 hover:from-blood-500 hover:to-red-500 text-white font-extrabold text-base rounded-2xl shadow-xl shadow-blood-600/40 transition-all flex items-center justify-center gap-2.5 group"
              >
                <Search className="w-5 h-5 text-blood-100 transition-transform" />
                Find Blood Available
                <ArrowRight className="w-4 h-4 transition-transform" />
              </a>

              <button
                onClick={() => onOpenAuth('register')}
                className="w-full sm:w-auto px-9 py-4.5 bg-white/10 hover:bg-white/15 text-white font-bold text-base rounded-2xl backdrop-blur-md border border-white/20 transition-all flex items-center justify-center gap-2.5"
              >
                <UserPlus className="w-5 h-5 text-blood-400" />
                Become a Donor
              </button>
            </div>

            {/* Prominent Emergency Button */}
            <div className="pt-4">
              <a
                href={getRouteHref('create-request', { emergency: true })}
                onClick={(e) => {
                  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
                    return;
                  }
                  e.preventDefault();
                  onOpenEmergency();
                }}
                className="inline-flex items-center gap-3.5 px-8 py-4.5 bg-gradient-to-r from-red-600 via-blood-600 to-rose-700 hover:from-red-700 hover:to-rose-800 text-white font-black text-sm uppercase tracking-wider rounded-full shadow-2xl transition-all border border-red-400/40"
              >
                <AlertTriangle className="w-6 h-6 text-amber-300" />
                <span>Urgent Emergency Request Needed? Click Here</span>
              </a>
            </div>

            {/* Mini Trust Stats Pill */}
            <div className="pt-8 flex flex-wrap justify-center items-center gap-6 text-slate-400 text-xs font-semibold">
              <div className="flex items-center gap-2 bg-slate-900/60 px-4 py-2 rounded-full border border-slate-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>38 Districts Covered</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-900/60 px-4 py-2 rounded-full border border-slate-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Verified Hospital Dashboards</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-900/60 px-4 py-2 rounded-full border border-slate-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>100% Privacy Protected</span>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* QUICK BLOOD GROUP DIRECTORY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-b from-white to-slate-50/80 p-8 sm:p-10 rounded-3xl border border-slate-200/90 shadow-sm space-y-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-slate-200/70 pb-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blood-50 text-blood-700 text-xs font-extrabold rounded-full uppercase tracking-wider mb-2 border border-blood-200/50">
                <Activity className="w-3.5 h-3.5" />
                Instant Directory
              </div>
              <h2 className="text-3xl font-extrabold text-slate-900 font-display">Search by Blood Group</h2>
              <p className="text-slate-500 text-xs sm:text-sm mt-1">Select your required blood type to discover matching active donors & nearest blood banks.</p>
            </div>
            <a
              href={getRouteHref('find-blood')}
              onClick={createSpaLinkHandler('find-blood', onNavigate)}
              className="text-xs font-extrabold text-blood-600 hover:text-blood-700 flex items-center gap-1 hover:underline"
            >
              View Full Matching Engine →
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3.5">
            {bloodGroups.map((group) => (
              <a
                key={group}
                href={getRouteHref('find-blood', { bloodGroup: group })}
                onClick={createSpaLinkHandler('find-blood', onNavigate, { bloodGroup: group })}
                className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-blood-500 hover:bg-gradient-to-b hover:from-blood-600 hover:to-blood-700 hover:text-white shadow-xs transition-all duration-200 text-center group flex flex-col items-center gap-2"
              >
                <div className="w-11 h-11 rounded-full bg-blood-50 group-hover:bg-white/20 text-blood-600 group-hover:text-white flex items-center justify-center font-extrabold text-sm transition-colors">
                  <BloodDropIcon variant="solid" className="w-5 h-5 text-blood-600 group-hover:text-white transition-colors" />
                </div>
                <span className="text-2xl font-black tracking-tight font-display">{group}</span>
                <span className="text-[10px] uppercase font-extrabold text-slate-400 group-hover:text-white/90">Find Matches</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* HOW FINDBLOOD WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-200/70 text-slate-700 text-xs font-extrabold rounded-full uppercase tracking-wider">
            Workflow Process
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 font-display">How FindBlood Saves Lives</h2>
          <p className="text-slate-600 text-sm">A transparent four-step process connecting blood seekers with nearby registered donors in minutes.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
          {[
            { step: '01', title: 'Submit Request', desc: 'Create a request specifying blood group, hospital location, and urgency status.', icon: <Search className="w-6 h-6 text-blood-600" /> },
            { step: '02', title: 'Intelligent Matching', desc: 'Our system instantly identifies compatible nearby donors and hospital inventories.', icon: <MapPin className="w-6 h-6 text-blood-600" /> },
            { step: '03', title: 'Instant Notification', desc: 'Verified donors receive real-time alerts and respond with "I can help".', icon: <Bell className="w-6 h-6 text-blood-600" /> },
            { step: '04', title: 'Direct Connection', desc: 'Requester and donor connect securely to complete the donation at the hospital.', icon: <Heart className="w-6 h-6 text-blood-600" /> },
          ].map((item, idx) => (
            <div key={idx} className="glass-card glass-card-hover p-7 rounded-3xl space-y-4 relative group">
              <div className="flex justify-between items-center">
                <div className="w-12 h-12 rounded-2xl bg-blood-50 border border-blood-100 flex items-center justify-center group-hover:bg-blood-600 group-hover:text-white transition-colors">
                  {item.icon}
                </div>
                <span className="text-3xl font-black text-slate-200 group-hover:text-blood-500/30 transition-colors font-display">{item.step}</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* WHY CHOOSE FINDBLOOD */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blood-50 text-blood-700 text-xs font-extrabold rounded-full uppercase tracking-wider border border-blood-200">
            Platform Capabilities
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 font-display">Engineered for Urgency & Trust</h2>
          <p className="text-slate-600 text-sm">Designed specifically to solve critical blood shortage challenges across all Tamil Nadu districts.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: <MapPin className="w-6 h-6 text-blood-600" />, title: 'District & Area Proximity', desc: 'Matches requests with nearby registered donors in Salem, Chennai, Coimbatore, Madurai, and 34 other districts.' },
            { icon: <Heart className="w-6 h-6 text-blood-600" />, title: 'Medical Blood Compatibility', desc: 'Handles strict blood group compatibility rules (e.g. O- universal donors, AB+ universal recipients).' },
            { icon: <AlertTriangle className="w-6 h-6 text-blood-600" />, title: 'Priority Emergency Pipeline', desc: 'High-priority emergency alerts dispatch SMS and push notifications to verified nearby donors immediately.' },
            { icon: <Bell className="w-6 h-6 text-blood-600" />, title: 'Real-Time Availability Toggle', desc: 'Donors easily switch their status between "Available" and "On Pause" to respect personal schedules.' },
            { icon: <Building2 className="w-6 h-6 text-blood-600" />, title: 'Verified Hospital Inventories', desc: 'Partner blood banks and hospitals update live inventory levels with timestamped transparency.' },
            { icon: <Shield className="w-6 h-6 text-blood-600" />, title: 'Strict Privacy Protection', desc: 'Personal contact numbers are protected and only shared with verified requesters upon consent.' },
          ].map((card, i) => (
            <div key={i} className="p-7 rounded-3xl bg-white border border-slate-200/80 hover:border-blood-300 hover:shadow-xl hover:shadow-blood-600/5 transition-all duration-300 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blood-50/80 border border-blood-100 flex items-center justify-center mb-4">
                {card.icon}
              </div>
              <h3 className="text-base font-bold text-slate-900">{card.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* LIVE PLATFORM METRICS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-900 text-white rounded-3xl p-10 sm:p-14 shadow-2xl relative overflow-hidden border border-slate-800">
          <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-blood-600/10 blur-[100px] rounded-full pointer-events-none"></div>

          <div className="relative z-10 space-y-10">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold font-display">Live Impact Across Tamil Nadu</h2>
              <p className="text-slate-400 text-xs">Real-time stats from active donors, hospitals, and successful donation connections.</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center divide-x divide-slate-800/80">
              <div className="space-y-1">
                <p className="text-4xl sm:text-5xl font-black text-blood-400 font-display">{stats.donors.toLocaleString()}+</p>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Registered Donors</p>
              </div>
              <div className="space-y-1">
                <p className="text-4xl sm:text-5xl font-black text-amber-400 font-display">{stats.activeRequests.toLocaleString()}</p>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Requests</p>
              </div>
              <div className="space-y-1">
                <p className="text-4xl sm:text-5xl font-black text-emerald-400 font-display">{stats.connections.toLocaleString()}+</p>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Lives Connected</p>
              </div>
              <div className="space-y-1">
                <p className="text-4xl sm:text-5xl font-black text-sky-400 font-display">{stats.hospitals.toLocaleString()}+</p>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Partner Hospitals</p>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};
