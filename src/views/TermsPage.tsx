import React from 'react';
import {
  AlertTriangle,
  Scale,
  Ban,
  Building2,
  ShieldAlert,
  ArrowLeft,
  ShieldCheck,
  PlusCircle,
} from 'lucide-react';
import { createSpaLinkHandler, getRouteHref } from '../seo/routeMeta';

interface TermsPageProps {
  onNavigate: (view: string, params?: Record<string, unknown>) => void;
}

export const TermsPage: React.FC<TermsPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white p-8 sm:p-10 rounded-3xl shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-rose-600/15 blur-[90px] rounded-full pointer-events-none" />
        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/15 text-amber-300 text-[11px] font-extrabold rounded-full uppercase tracking-wider border border-amber-500/30">
            <Scale className="w-3.5 h-3.5" />
            Platform Terms & Medical Safety
          </div>
          <h1 className="text-3xl sm:text-4xl font-black font-display tracking-tight">
            Terms of Service & Medical Disclaimer
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Rules governing the use of FindBlood across Tamil Nadu, mandatory voluntary-donation standards, and critical medical safety boundaries.
          </p>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider pt-1">
            Last Updated: December 4, 2026
          </p>
        </div>
      </div>

      {/* Prominent Medical Disclaimer Callout */}
      <div className="p-6 sm:p-8 rounded-3xl bg-amber-50 border-2 border-amber-200 shadow-xs space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-2 text-xs sm:text-sm text-amber-950 leading-relaxed">
            <h2 className="text-base font-black text-amber-900 font-display">
              Critical Medical & Emergency Disclaimer
            </h2>
            <p>
              <strong>FindBlood is strictly a software coordination platform</strong> connecting voluntary blood donors, patients/seekers, hospitals, and blood banks across Tamil Nadu. It is <strong>not</strong> a hospital, licensed blood bank, diagnostic laboratory, or emergency medical service, and does not provide medical advice or determine clinical eligibility.
            </p>
            <p>
              All donor eligibility screening, infectious-disease testing, ABO/Rh compatibility cross-matching, blood collection, storage, and transfusion must be performed exclusively by qualified medical professionals at licensed healthcare facilities in accordance with Indian healthcare regulations.
            </p>
            <p className="font-bold text-red-800">
              In critical medical emergencies, always contact emergency services (108 / 112) and your treating hospital&apos;s licensed blood bank directly rather than relying solely on online responses.
            </p>
          </div>
        </div>
      </div>

      {/* Detailed Terms Sections */}
      <div className="bg-white p-6 sm:p-10 rounded-3xl border border-slate-200/90 shadow-xs space-y-8 text-sm text-slate-600 leading-relaxed">
        <section className="space-y-2.5">
          <h2 className="text-lg font-extrabold text-slate-900 font-display">
            1. Acceptance of Terms
          </h2>
          <p>
            By accessing or creating an account on FindBlood (<span className="font-semibold text-slate-800">findblood.frozenn.in</span>), you agree to be bound by these Terms of Service and our{' '}
            <a
              href={getRouteHref('privacy')}
              onClick={createSpaLinkHandler('privacy', onNavigate)}
              className="text-blood-600 font-bold hover:underline"
            >
              Privacy Policy
            </a>
            . If you do not agree with these terms, please discontinue use of the platform.
          </p>
        </section>

        <section className="space-y-2.5 border-t border-slate-100 pt-6">
          <h2 className="text-lg font-extrabold text-slate-900 font-display flex items-center gap-2">
            <Ban className="w-4 h-4 text-blood-600" />
            <span>2. Strictly Voluntary & Non-Commercial Blood Donation</span>
          </h2>
          <p>
            Consistent with Indian law and National Blood Transfusion guidelines, blood donation coordinated through FindBlood must be <strong>100% voluntary and unpaid</strong>. Users are strictly prohibited from:
          </p>
          <ul className="space-y-2 list-disc pl-5">
            <li>Demanding, offering, paying, or brokering money, gifts, commissions, or favors in exchange for blood, donor introductions, or inventory reservations.</li>
            <li>Misusing the platform for commercial solicitation, spam, or unauthorized promotional activity.</li>
          </ul>
          <p>
            Violations result in immediate account suspension or removal and may be escalated where required by law.
          </p>
        </section>

        <section className="space-y-3 border-t border-slate-100 pt-6">
          <h2 className="text-lg font-extrabold text-slate-900 font-display flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blood-600" />
            <span>3. User & Institutional Responsibilities</span>
          </h2>
          <ul className="space-y-2.5 list-disc pl-5">
            <li>
              <strong className="text-slate-900">Blood Donors:</strong> You confirm that your blood group and Tamil Nadu district/city profile details are accurate to the best of your knowledge. You must pause your availability whenever unwell, recently tattooed/pierced, on disqualifying medication, or within standard medical recovery intervals between donations, and honestly answer all pre-donation screening questions posed by hospital staff.
            </li>
            <li>
              <strong className="text-slate-900">Blood Seekers & Requesters:</strong> You must submit genuine hospital blood requests only, specify accurate urgency levels, hospital names, and contact numbers, and promptly mark requests as <em>Fulfilled</em> or <em>Cancelled</em> in your Seeker Dashboard once resolved. False emergency alerts abuse community trust and are prohibited.
            </li>
            <li>
              <strong className="text-slate-900">Hospitals & Blood Banks:</strong> Institutional accounts must hold valid regulatory licenses under applicable central and Tamil Nadu state health authorities, submit truthful licensing and contact information for platform verification, and keep published blood unit counts responsibly updated.
            </li>
          </ul>
        </section>

        <section className="space-y-2.5 border-t border-slate-100 pt-6">
          <h2 className="text-lg font-extrabold text-slate-900 font-display flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-blood-600" />
            <span>4. Acceptable Use & Privacy Respect</span>
          </h2>
          <p>
            You agree not to scrape, harvest, reverse-engineer, bypass security rules, harass other users, or share a donor&apos;s or patient&apos;s contact details for any purpose unrelated to the immediate blood request at hand. Automated flooding or artificial queries against platform APIs are prohibited.
          </p>
        </section>

        <section className="space-y-2.5 border-t border-slate-100 pt-6">
          <h2 className="text-lg font-extrabold text-slate-900 font-display">
            5. Availability Guarantees & Limitation of Liability
          </h2>
          <p>
            FindBlood is provided on an <strong>&ldquo;AS IS&rdquo;</strong> and <strong>&ldquo;AS AVAILABLE&rdquo;</strong> basis. Donor matches, response times, and hospital inventory listings depend on voluntary user participation, institutional data updates, and internet/service availability. FindBlood does not warrant that compatible donors or blood stock shown online will remain physically available when you reach a facility.
          </p>
          <p>
            To the fullest extent permitted by applicable law, FindBlood and its contributors are not liable for any indirect, incidental, or consequential damages arising from delayed matches, inaccurate third-party stock updates, offline interactions, or clinical procedures performed by third-party facilities.
          </p>
        </section>

        <section className="space-y-2.5 border-t border-slate-100 pt-6">
          <h2 className="text-lg font-extrabold text-slate-900 font-display">
            6. Moderation, Verification & Governing Law
          </h2>
          <p>
            Platform administrators reserve the right to verify institutional credentials, moderate active requests, or suspend accounts that violate safety, accuracy, or anti-commercialization rules. These Terms are governed by the laws of India, with courts in Tamil Nadu having appropriate jurisdiction.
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
            href={getRouteHref('privacy')}
            onClick={createSpaLinkHandler('privacy', onNavigate)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold rounded-xl transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Read Privacy Policy</span>
          </a>
          <a
            href={getRouteHref('create-request')}
            onClick={createSpaLinkHandler('create-request', onNavigate)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blood-50 hover:bg-blood-100 text-blood-700 text-xs font-extrabold rounded-xl transition-colors"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Request Blood</span>
          </a>
        </div>
      </div>
    </div>
  );
};
