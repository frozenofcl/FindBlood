import React, { useState, useEffect } from 'react';
import { X, Building2, UserCheck, AlertCircle, Shield, Droplets } from 'lucide-react';
import { BloodDropIcon } from './BloodDropIcon';
import { useAuth } from '../context/useAuth';
import { api } from '../services/api';
import type { BloodGroupType, District } from '../types';
import { createSpaLinkHandler, getRouteHref } from '../seo/routeMeta';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'login' | 'register' | 'recovery';
  onClose: () => void;
  onSuccess: () => void;
  onNavigate?: (view: string, params?: Record<string, unknown>) => void;
}

const BLOOD_GROUPS: BloodGroupType[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode,
  onClose,
  onSuccess,
  onNavigate,
}) => {
  const { login, register, clearPasswordRecovery } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'recovery'>(initialMode);

  const [role, setRole] = useState<'DONOR' | 'SEEKER' | 'HOSPITAL' | 'BLOOD_BANK'>('DONOR');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');

  // Donor-specific registration fields
  const [bloodGroup, setBloodGroup] = useState<BloodGroupType>('O+');
  const [districts, setDistricts] = useState<District[]>([]);
  const [districtId, setDistrictId] = useState<number | undefined>(undefined);

  // Organization registration fields
  const [orgName, setOrgName] = useState('');
  const [orgAddress, setOrgAddress] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setErrorMsg('');
      setSuccessMsg('');
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (isOpen && districts.length === 0) {
      api.locations
        .getDistricts('Tamil Nadu')
        .then((data) => {
          setDistricts(data);
          const salem = data.find((d) => d.name === 'Salem') || data[0];
          if (salem) setDistrictId(salem.id);
        })
        .catch(() => {});
    }
  }, [isOpen, districts.length]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        await login({ email, password });
        onSuccess();
      } else if (mode === 'register') {
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters.');
        }

        const result = await register({
          email,
          password,
          first_name: firstName,
          last_name: lastName,
          role,
          phone_number: phoneNumber,
          blood_group: role === 'DONOR' ? bloodGroup : undefined,
          district_id: districtId,
          org_name: role === 'HOSPITAL' || role === 'BLOOD_BANK' ? orgName : undefined,
          org_address: role === 'HOSPITAL' || role === 'BLOOD_BANK' ? orgAddress : undefined,
          license_number: role === 'HOSPITAL' || role === 'BLOOD_BANK' ? licenseNumber : undefined,
        });

        if (result.needsEmailConfirmation) {
          setSuccessMsg(result.message);
        } else {
          onSuccess();
        }
      } else if (mode === 'forgot') {
        const res = await api.auth.resetPassword(email);
        setSuccessMsg(res.message);
      } else if (mode === 'recovery') {
        if (password.length < 6) {
          throw new Error('New password must be at least 6 characters.');
        }
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        await api.auth.updatePassword(password);
        clearPasswordRecovery();
        setSuccessMsg('Password updated! You are now signed in.');
        setTimeout(() => onSuccess(), 1200);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred. Please try again.';
      setErrorMsg(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden my-8">
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-slate-900 via-slate-900 to-blood-950 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-1.5 text-white/70 hover:text-white rounded-full hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-slate-900 border border-blood-600/40 flex items-center justify-center shadow-md">
              <BloodDropIcon variant="gradient" className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-black font-display">
                {mode === 'login' && 'Welcome Back'}
                {mode === 'register' && 'Join FindBlood'}
                {mode === 'forgot' && 'Reset Password'}
                {mode === 'recovery' && 'Set New Password'}
              </h3>
              <p className="text-xs text-slate-300 font-medium">Tamil Nadu Blood Donation Platform</p>
            </div>
          </div>
        </div>

        {/* Tab Selector */}
        {mode !== 'recovery' && (
          <div className="flex border-b border-slate-100 bg-slate-50/70 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className={`flex-1 py-2.5 text-xs font-extrabold rounded-xl transition-all ${
                mode === 'login' ? 'bg-white text-blood-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className={`flex-1 py-2.5 text-xs font-extrabold rounded-xl transition-all ${
                mode === 'register' ? 'bg-white text-blood-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Register
            </button>
          </div>
        )}

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-2 text-red-700 text-xs font-bold">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-700 text-xs font-bold">
              {successMsg}
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-2">
              <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider">Account Role</label>
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setRole('DONOR')}
                  className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 ${
                    role === 'DONOR'
                      ? 'border-blood-600 bg-blood-50 text-blood-700 ring-2 ring-blood-500/20 font-extrabold'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 font-bold'
                  }`}
                >
                  <BloodDropIcon variant="solid" className="w-4 h-4 text-blood-600" />
                  <span className="text-[10px]">Donor</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('SEEKER')}
                  className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 ${
                    role === 'SEEKER'
                      ? 'border-blood-600 bg-blood-50 text-blood-700 ring-2 ring-blood-500/20 font-extrabold'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 font-bold'
                  }`}
                >
                  <UserCheck className="w-4 h-4 text-blue-600" />
                  <span className="text-[10px]">Seeker</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('HOSPITAL')}
                  className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 ${
                    role === 'HOSPITAL'
                      ? 'border-blood-600 bg-blood-50 text-blood-700 ring-2 ring-blood-500/20 font-extrabold'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 font-bold'
                  }`}
                >
                  <Building2 className="w-4 h-4 text-emerald-600" />
                  <span className="text-[10px]">Hospital</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('BLOOD_BANK')}
                  className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center gap-1 ${
                    role === 'BLOOD_BANK'
                      ? 'border-blood-600 bg-blood-50 text-blood-700 ring-2 ring-blood-500/20 font-extrabold'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 font-bold'
                  }`}
                >
                  <Droplets className="w-4 h-4 text-rose-600" />
                  <span className="text-[10px]">Blood Bank</span>
                </button>
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">First Name *</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Karthik"
                  className="w-full px-3.5 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blood-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Last Name *</label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Raja"
                  className="w-full px-3.5 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blood-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode !== 'recovery' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="karthik@example.com"
                className="w-full px-3.5 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blood-500 focus:outline-none"
              />
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blood-500 focus:outline-none"
              />
            </div>
          )}

          {mode === 'register' && role === 'DONOR' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Blood Group *</label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value as BloodGroupType)}
                  className="w-full px-3.5 py-2.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blood-500 focus:outline-none"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">District *</label>
                <select
                  value={districtId || ''}
                  onChange={(e) => setDistrictId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blood-500 focus:outline-none"
                >
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {mode === 'register' && (role === 'HOSPITAL' || role === 'BLOOD_BANK') && (
            <div className="space-y-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {role === 'HOSPITAL' ? 'Hospital Name *' : 'Blood Bank Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g. Salem Medical Center"
                  className="w-full px-3.5 py-2.5 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blood-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">License No.</label>
                  <input
                    type="text"
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder="TN-HOSP-..."
                    className="w-full px-3.5 py-2.5 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blood-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">District *</label>
                  <select
                    value={districtId || ''}
                    onChange={(e) => setDistrictId(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-xs font-bold bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blood-500 focus:outline-none"
                  >
                    {districts.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Address *</label>
                <input
                  type="text"
                  required
                  value={orgAddress}
                  onChange={(e) => setOrgAddress(e.target.value)}
                  placeholder="Street, Area, Tamil Nadu"
                  className="w-full px-3.5 py-2.5 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blood-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-700">
                  {mode === 'recovery' ? 'New Password' : 'Password'}
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setErrorMsg('');
                      setSuccessMsg('');
                    }}
                    className="text-[11px] font-bold text-blood-600 hover:underline"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blood-500 focus:outline-none"
              />
            </div>
          )}

          {mode === 'recovery' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blood-500 focus:outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 bg-gradient-to-r from-blood-600 to-red-600 hover:from-blood-700 hover:to-red-700 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-blood-600/30 transition-all disabled:opacity-50"
          >
            {isSubmitting
              ? 'Processing...'
              : mode === 'login'
              ? 'Sign In to Account'
              : mode === 'register'
              ? 'Create Account'
              : mode === 'forgot'
              ? 'Send Reset Link'
              : 'Update Password'}
          </button>

          {mode === 'register' && onNavigate && (
            <p className="text-[11px] text-slate-500 text-center leading-relaxed">
              By creating an account, you confirm voluntary participation and agree to our{' '}
              <a
                href={getRouteHref('terms')}
                onClick={createSpaLinkHandler('terms', onNavigate, undefined, onClose)}
                className="text-blood-600 font-bold hover:underline"
              >
                Terms of Service
              </a>{' '}
              and{' '}
              <a
                href={getRouteHref('privacy')}
                onClick={createSpaLinkHandler('privacy', onNavigate, undefined, onClose)}
                className="text-blood-600 font-bold hover:underline"
              >
                Privacy Policy
              </a>
              .
            </p>
          )}
        </form>

        {/* Footer info */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 text-center text-xs text-slate-500 font-medium flex items-center justify-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-emerald-600" />
          <span>Secured by Supabase Auth & Row Level Security</span>
        </div>
      </div>
    </div>
  );
};
