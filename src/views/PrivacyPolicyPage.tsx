import React from 'react';
import {
  ShieldCheck,
  Lock,
  EyeOff,
  Database,
  UserCheck,
  Bell,
  ArrowLeft,
  FileText,
  Search,
} from 'lucide-react';
import { createSpaLinkHandler, getRouteHref } from '../seo/routeMeta';

interface PrivacyPolicyPageProps {
  onNavigate: (view: string, params?: Record<string, unknown>) => void;
}

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white p-8 sm:p-10 rounded-3xl shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-blood-600/15 blur-[90px] rounded-full pointer-events-none" />
        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/15 text-emerald-300 text-[11px] font-extrabold rounded-full uppercase tracking-wider border border-emerald-500/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            Privacy & Data Protection
          </div>
          <h1 className="text-3xl sm:text-4xl font-black font-display tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            How FindBlood collects, masks, secures, and coordinates donor, seeker, and hospital information across Tamil Nadu.
          </p>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider pt-1">
            Last Updated: December 4, 2026
          </p>
        </div>
      </div>

      {/* Key Privacy Commitments */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs space-y-2">
          <div className="w-9 h-9 rounded-xl bg-blood-50 text-blood-600 flex items-center justify-center">
            <EyeOff className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-extrabold text-slate-900">Masked Donor Directory</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Public blood searches display masked donor labels, district/city, and blood group — never direct email addresses or phone numbers.
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs space-y-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Lock className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-extrabold text-slate-900">Row Level Security</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Database access is enforced by PostgreSQL Row Level Security (RLS) rules scoped strictly to each authenticated account role.
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs space-y-2">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <UserCheck className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-extrabold text-slate-900">Consent-Based Contact</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Seekers notify donors through explicit in-app connection requests and blood request alerts, and donors choose when to respond.
          </p>
        </div>
      </div>

      {/* Detailed Policy Sections */}
      <div className="bg-white p-6 sm:p-10 rounded-3xl border border-slate-200/90 shadow-xs space-y-8 text-sm text-slate-600 leading-relaxed">
        <section className="space-y-2.5">
          <h2 className="text-lg font-extrabold text-slate-900 font-display">
            1. Scope & Purpose of Processing
          </h2>
          <p>
            FindBlood (<span className="font-semibold text-slate-800">findblood.frozenn.in</span>) is a voluntary blood donation and hospital blood stock coordination platform serving districts across Tamil Nadu, India. We collect and process only the information reasonably necessary to match blood seekers with compatible available donors and verified hospitals or blood banks, aligned with data minimization and consent principles under India&apos;s Digital Personal Data Protection (DPDP) framework.
          </p>
        </section>

        <section className="space-y-3 border-t border-slate-100 pt-6">
          <h2 className="text-lg font-extrabold text-slate-900 font-display flex items-center gap-2">
            <Database className="w-4 h-4 text-blood-600" />
            <span>2. Information We Collect</span>
          </h2>
          <ul className="space-y-2.5 list-disc pl-5">
            <li>
              <strong className="text-slate-900">Account & Authentication Details:</strong> Email address, authentication credentials (handled via Supabase Auth), full name, phone number, and selected platform role (Blood Donor, Blood Seeker, Hospital, or Blood Bank).
            </li>
            <li>
              <strong className="text-slate-900">Blood Donor Profiles:</strong> Blood group, Tamil Nadu district/city (and optional area), availability status (Available, Temporarily Unavailable, or Not Available), contact preference, optional donor bio, and voluntary self-logged donation history (date, units, hospital name).
            </li>
            <li>
              <strong className="text-slate-900">Blood Request Submissions:</strong> Patient reference name, required blood group, units needed, urgency level (Normal, Urgent, or Emergency), hospital name, district/city, required date, optional coordination notes, and requester contact phone number.
            </li>
            <li>
              <strong className="text-slate-900">Hospital & Blood Bank Profiles:</strong> Facility name, license number submitted for administrative verification, street address, district/city, public institutional phone/helpline numbers, and blood unit stock counts per blood group.
            </li>
            <li>
              <strong className="text-slate-900">Notifications & Session Storage:</strong> In-app dispatch notifications, connection request statuses, and essential browser storage maintained by Supabase Auth to keep you signed in securely. FindBlood does not run third-party behavioral advertising cookies or sell user data.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5 border-t border-slate-100 pt-6">
          <h2 className="text-lg font-extrabold text-slate-900 font-display">
            3. Public Visibility vs. Protected Information
          </h2>
          <p>
            To balance rapid emergency coordination with individual privacy:
          </p>
          <ul className="space-y-2 list-disc pl-5">
            <li>
              <strong className="text-slate-900">Donor Directory Protection:</strong> Public search results on <span className="font-semibold text-slate-800">/find-blood</span> show only masked donor display labels, blood group compatibility, verification badge, coarse location (district/city), and availability status. Your personal email address and exact residential location are never exposed in public directory searches.
            </li>
            <li>
              <strong className="text-slate-900">Consent-Based Coordination:</strong> When a signed-in seeker sends a connection request or creates a matching blood request, you receive an in-app notification (<Bell className="w-3.5 h-3.5 inline text-blood-600 mx-0.5" />) and decide whether to respond or share contact information for coordination.
            </li>
            <li>
              <strong className="text-slate-900">Active Blood Requests:</strong> Active requests are visible to eligible authenticated users so nearby donors can see where blood is needed. Do not put sensitive clinical test reports or confidential medical diagnostics in the optional Notes field.
            </li>
            <li>
              <strong className="text-slate-900">Institutional Directories:</strong> Verified hospitals and blood banks display institutional names, addresses, helpline numbers, and live stock counts publicly so patients can reach licensed facilities directly.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5 border-t border-slate-100 pt-6">
          <h2 className="text-lg font-extrabold text-slate-900 font-display">
            4. Data Storage, Security & Infrastructure
          </h2>
          <p>
            FindBlood hosts its web frontend on Vercel and uses Supabase (PostgreSQL database and authentication hosted in the <span className="font-semibold text-slate-800">ap-south-1</span> Mumbai, India region) with HTTPS/TLS encryption in transit and database-level Row Level Security (RLS) policies to isolate private profile fields, notifications, and role dashboards.
          </p>
          <p>
            While we apply technical safeguards to restrict unauthorized access, no online service can guarantee absolute immunity against all risks. Users are responsible for keeping account passwords confidential and signing out on shared devices.
          </p>
        </section>

        <section className="space-y-2.5 border-t border-slate-100 pt-6">
          <h2 className="text-lg font-extrabold text-slate-900 font-display">
            5. Your Controls, Availability & Data Updates
          </h2>
          <ul className="space-y-2 list-disc pl-5">
            <li>
              <strong className="text-slate-900">Pause Visibility Anytime:</strong> Donors can switch their status to <em>Temporarily Unavailable</em> or <em>Not Available</em> at any time from the Donor Dashboard to stop appearing as an active match.
            </li>
            <li>
              <strong className="text-slate-900">Manage Active Requests:</strong> Seekers can mark blood requests as <em>Fulfilled</em> or <em>Cancelled</em> directly in the Seeker Dashboard once coordination is complete.
            </li>
            <li>
              <strong className="text-slate-900">Accuracy & Removal Requests:</strong> You may update profile, district, availability, and inventory records in your role dashboard, or request moderation/removal of inaccurate records through platform administration channels on <span className="font-semibold text-slate-800">findblood.frozenn.in</span>.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5 border-t border-slate-100 pt-6">
          <h2 className="text-lg font-extrabold text-slate-900 font-display">
            6. Policy Updates
          </h2>
          <p>
            We may update this Privacy Policy as platform features, security controls, or Indian legal requirements evolve. Changes take effect once published on this page with an updated effective date.
          </p>
        </section>

        {/* Footer Navigation Actions */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
          <a
            href={getRouteHref('landing')}
            onClick={createSpaLinkHandler('landing', onNavigate)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold rounded-xl transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </a>
          <a
            href={getRouteHref('terms')}
            onClick={createSpaLinkHandler('terms', onNavigate)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold rounded-xl transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-blood-600" />
            <span>Read Terms of Service</span>
          </a>
          <a
            href={getRouteHref('find-blood')}
            onClick={createSpaLinkHandler('find-blood', onNavigate)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blood-50 hover:bg-blood-100 text-blood-700 text-xs font-extrabold rounded-xl transition-colors"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Find Blood</span>
          </a>
        </div>
      </div>
    </div>
  );
};
