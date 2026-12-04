import React from 'react';
import { ShieldCheck, MapPin, AlertCircle, ArrowUpRight, Siren } from 'lucide-react';
import { BloodDropIcon } from './BloodDropIcon';
import { createSpaLinkHandler, getRouteHref } from '../seo/routeMeta';

interface FooterProps {
  onNavigate: (view: string, params?: Record<string, unknown>) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-slate-950 text-slate-300 mt-auto border-t border-slate-900 relative overflow-hidden">
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[600px] h-[200px] bg-blood-900/10 blur-[100px] pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          
          {/* Col 1: Brand & Tagline */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-slate-900 border border-blood-600/30 flex items-center justify-center text-white shadow-lg shadow-blood-600/30">
                <BloodDropIcon variant="gradient" className="w-6 h-6" />
              </div>
              <span className="font-extrabold text-2xl text-white font-display">Find<span className="text-blood-500">Blood</span></span>
            </div>
            <p className="text-xs font-extrabold text-blood-400 uppercase tracking-widest">
              Find blood. Save lives.
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Official real-time emergency blood dispatch & verified donor network operating across all 38 districts of Tamil Nadu.
            </p>
          </div>

          {/* Col 2: Quick Navigation */}
          <div className="space-y-4">
            <h2 className="text-xs font-extrabold text-slate-100 uppercase tracking-wider">Quick Actions</h2>
            <ul className="space-y-2.5 text-xs font-medium text-slate-400">
              <li>
                <a
                  href={getRouteHref('find-blood')}
                  onClick={createSpaLinkHandler('find-blood', onNavigate)}
                  className="hover:text-blood-400 transition-colors flex items-center gap-1 group"
                >
                  <span>Search Available Donors</span>
                  <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </a>
              </li>
              <li>
                <a
                  href={getRouteHref('create-request')}
                  onClick={createSpaLinkHandler('create-request', onNavigate)}
                  className="hover:text-blood-400 transition-colors flex items-center gap-1 group"
                >
                  <span>Post a Blood Request</span>
                  <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </a>
              </li>
              <li>
                <a
                  href={getRouteHref('create-request', { emergency: true })}
                  onClick={createSpaLinkHandler('create-request', onNavigate, { emergency: true })}
                  className="text-blood-400 font-extrabold hover:underline flex items-center gap-1.5"
                >
                  <span className="w-2 h-2 rounded-full bg-blood-500"></span>
                  <span className="flex items-center gap-1.5"><Siren className="w-3.5 h-3.5 text-rose-400" />Emergency Request Dispatch</span>
                </a>
              </li>
              <li>
                <a
                  href={getRouteHref('landing')}
                  onClick={createSpaLinkHandler('landing', onNavigate)}
                  className="hover:text-blood-400 transition-colors inline-block"
                >
                  How FindBlood Works
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Tamil Nadu Coverage */}
          <div className="space-y-4">
            <h2 className="text-xs font-extrabold text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-blood-500" />
              State Coverage
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Serving all 38 Tamil Nadu districts including Salem, Chennai, Coimbatore, Madurai, Tiruchirappalli, Erode, Tiruppur, and Vellore.
            </p>
            <div className="pt-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-400 bg-emerald-950/80 border border-emerald-800/80 px-3.5 py-1.5 rounded-full shadow-xs">
                <ShieldCheck className="w-3.5 h-3.5" /> Verified TN Hospital Network
              </span>
            </div>
          </div>

          {/* Col 4: Medical Safety Notice */}
          <div className="space-y-4">
            <h2 className="text-xs font-extrabold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-400" />
              Medical Guidelines
            </h2>
            <p className="text-[11px] text-slate-400 leading-relaxed bg-slate-900/90 p-4 rounded-2xl border border-slate-800/80 shadow-xs">
              FindBlood is an immediate donor-patient matching software platform. Blood collection and transfusion are performed exclusively by licensed medical staff at qualified hospital facilities.
            </p>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="border-t border-slate-900 mt-12 pt-8 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} FindBlood Tamil Nadu. Built for public emergency response.</p>
          <div className="flex gap-6 font-medium">
            <a
              href={getRouteHref('privacy')}
              onClick={createSpaLinkHandler('privacy', onNavigate)}
              className="hover:text-slate-300 transition-colors"
            >
              Privacy Policy
            </a>
            <a
              href={getRouteHref('terms')}
              onClick={createSpaLinkHandler('terms', onNavigate)}
              className="hover:text-slate-300 transition-colors"
            >
              Terms of Service
            </a>
            <a
              href={getRouteHref('hospital-dashboard')}
              onClick={createSpaLinkHandler('hospital-dashboard', onNavigate)}
              className="hover:text-slate-300 transition-colors"
            >
              Hospital Onboarding
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
