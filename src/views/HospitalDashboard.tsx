import React, { useState, useEffect, useCallback } from 'react';
import { Building2, Clock, ShieldCheck, Plus, Minus, Save, MapPin, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import type { HospitalProfile, BloodBankProfile, BloodGroupType, District } from '../types';
import { api } from '../services/api';

interface HospitalDashboardProps {
  onNavigate: (view: string) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

const DEFAULT_INVENTORY: Record<BloodGroupType, { units: number; status: string }> = {
  'A+': { units: 0, status: 'OUT_OF_STOCK' },
  'A-': { units: 0, status: 'OUT_OF_STOCK' },
  'B+': { units: 0, status: 'OUT_OF_STOCK' },
  'B-': { units: 0, status: 'OUT_OF_STOCK' },
  'AB+': { units: 0, status: 'OUT_OF_STOCK' },
  'AB-': { units: 0, status: 'OUT_OF_STOCK' },
  'O+': { units: 0, status: 'OUT_OF_STOCK' },
  'O-': { units: 0, status: 'OUT_OF_STOCK' },
};

export const HospitalDashboard: React.FC<HospitalDashboardProps> = ({ onOpenAuth }) => {
  const { user } = useAuth();
  const [orgProfile, setOrgProfile] = useState<HospitalProfile | BloodBankProfile | null>(null);
  const [inventory, setInventory] = useState<Record<BloodGroupType, { units: number; status: string }>>(DEFAULT_INVENTORY);
  const [lastUpdatedText, setLastUpdatedText] = useState<string>('Not updated yet');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Onboarding form when org profile is missing
  const [districts, setDistricts] = useState<District[]>([]);
  const [orgType, setOrgType] = useState<'hospital' | 'blood_bank'>('hospital');
  const [orgName, setOrgName] = useState('');
  const [licenseNo, setLicenseNo] = useState('');
  const [address, setAddress] = useState('');
  const [districtId, setDistrictId] = useState<number>(0);
  const [phone, setPhone] = useState('');
  const [helpline, setHelpline] = useState('');
  const [isCreatingOrg, setIsCreatingOrg] = useState(false);

  const loadOrganizationData = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.hospitals.getProfile();
      if (!data) {
        setOrgProfile(null);
        const distList = await api.locations.getDistricts('Tamil Nadu');
        setDistricts(distList);
        if (distList[0]) setDistrictId(distList[0].id);
        return;
      }

      setOrgProfile(data.profile);
      if (data.profile.inventory && data.profile.inventory.length > 0) {
        const invMap: Record<BloodGroupType, { units: number; status: string }> = { ...DEFAULT_INVENTORY };
        data.profile.inventory.forEach((item) => {
          invMap[item.blood_group] = {
            units: item.units_available,
            status: item.status,
          };
          if (item.last_updated_human) {
            setLastUpdatedText(item.last_updated_human);
          }
        });
        setInventory(invMap);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load organization profile.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && (user.role === 'HOSPITAL' || user.role === 'BLOOD_BANK')) {
      setOrgType(user.role === 'BLOOD_BANK' ? 'blood_bank' : 'hospital');
      void loadOrganizationData();
    } else {
      setIsLoading(false);
    }
  }, [user, loadOrganizationData]);

  const handleCreateOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!districtId) return;
    setIsCreatingOrg(true);
    setErrorMsg(null);
    try {
      await api.hospitals.createOrganizationProfile(orgType, {
        name: orgName,
        license_number: licenseNo,
        address,
        district_id: districtId,
        phone,
        emergency_helpline: helpline,
      });
      await loadOrganizationData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to register organization.');
    } finally {
      setIsCreatingOrg(false);
    }
  };

  const handleUnitChange = (bg: BloodGroupType, delta: number) => {
    setInventory((prev) => {
      const current = prev[bg];
      const newUnits = Math.max(0, current.units + delta);
      let newStatus = 'AVAILABLE';
      if (newUnits === 0) newStatus = 'OUT_OF_STOCK';
      else if (newUnits <= 3) newStatus = 'CRITICAL';

      return {
        ...prev,
        [bg]: { units: newUnits, status: newStatus },
      };
    });
  };

  const handleSaveInventory = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    setErrorMsg(null);
    try {
      const payload = Object.entries(inventory).map(([bg, val]) => ({
        blood_group: bg as BloodGroupType,
        units_available: val.units,
        status: val.status,
      }));

      await api.hospitals.updateInventory(payload);
      setLastUpdatedText('Just now');
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to publish inventory update.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-4 px-4">
        <Building2 className="w-12 h-12 text-emerald-600 mx-auto" />
        <h2 className="text-2xl font-black text-slate-900 font-display">Hospital / Blood Bank Portal</h2>
        <p className="text-xs text-slate-500">Log in with your hospital organization credentials to manage live blood inventory.</p>
        <button onClick={() => onOpenAuth('login')} className="px-6 py-3 bg-blood-600 text-white font-extrabold text-xs rounded-2xl shadow-md">
          Log In
        </button>
      </div>
    );
  }

  if (user.role !== 'HOSPITAL' && user.role !== 'BLOOD_BANK') {
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-3 px-4">
        <Building2 className="w-10 h-10 text-slate-400 mx-auto" />
        <h2 className="text-xl font-black text-slate-900 font-display">Hospital & Blood Bank Portal</h2>
        <p className="text-xs text-slate-500">Register a Hospital or Blood Bank account to manage institutional blood inventories.</p>
      </div>
    );
  }

  if (!isLoading && !orgProfile) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 font-display">Complete Organization Onboarding</h2>
              <p className="text-xs text-slate-500">Submit hospital/blood bank details for administrator verification.</p>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-bold">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleCreateOrganization} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Organization Name *</label>
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="e.g. Salem Medical Center"
                className="w-full px-4 py-3 text-xs bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">License Number</label>
                <input
                  type="text"
                  value={licenseNo}
                  onChange={(e) => setLicenseNo(e.target.value)}
                  placeholder="TN-HOSP-2026-..."
                  className="w-full px-4 py-3 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">District *</label>
                <select
                  value={districtId}
                  onChange={(e) => setDistrictId(Number(e.target.value))}
                  className="w-full px-4 py-3 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl"
                >
                  {districts.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Full Address *</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, Area, Tamil Nadu"
                className="w-full px-4 py-3 text-xs bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 427 241 6231"
                  className="w-full px-4 py-3 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Emergency Helpline</label>
                <input
                  type="tel"
                  value={helpline}
                  onChange={(e) => setHelpline(e.target.value)}
                  placeholder="108 / +91 ..."
                  className="w-full px-4 py-3 text-xs bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isCreatingOrg}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-2xl shadow-md disabled:opacity-50"
            >
              {isCreatingOrg ? 'Submitting...' : 'Submit for Verification'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const bloodGroups: BloodGroupType[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="bg-slate-900 text-white p-8 rounded-3xl shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blood-600/10 blur-[80px] rounded-full pointer-events-none"></div>

        <div className="flex items-center gap-4 relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-2xl shadow-lg">
            <Building2 className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-black font-display">{orgProfile?.name || 'Organization Portal'}</h1>
              <span
                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 border ${
                  orgProfile?.verification_status === 'VERIFIED'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : orgProfile?.verification_status === 'REJECTED'
                    ? 'bg-red-500/20 text-red-300 border-red-500/30'
                    : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" /> {orgProfile?.verification_status || 'PENDING'}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1 flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-blood-400" /> {orgProfile?.address || 'Tamil Nadu'}
            </p>
          </div>
        </div>

        {/* Live Last Updated Timestamp Indicator */}
        <div className="bg-slate-800/80 backdrop-blur-md p-4 rounded-2xl border border-slate-700 text-right relative z-10">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-300 block">Inventory Live Status</span>
          <div className="flex items-center gap-2 text-emerald-400 font-extrabold text-xs mt-1">
            <Clock className="w-4 h-4" />
            <span>Updated: {lastUpdatedText}</span>
          </div>
        </div>
      </div>

      {orgProfile?.verification_status === 'PENDING' && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 text-xs font-bold flex items-center gap-2.5">
          <Clock className="w-5 h-5 text-amber-600 shrink-0" />
          <span>Your organization is awaiting administrator verification. You can prepare your inventory below; it will appear in public search once verified.</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {saveSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center gap-2 shadow-xs animate-in fade-in">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Live blood inventory units successfully updated!</span>
        </div>
      )}

      {/* BLOOD INVENTORY MANAGEMENT BOARD */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200/90 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 font-display">Manage Live Blood Inventory Units</h2>
            <p className="text-xs text-slate-500 mt-0.5">Update available units per blood group. Changes update public blood availability instantly for verified facilities.</p>
          </div>

          <button
            onClick={handleSaveInventory}
            disabled={isSaving}
            className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-2xl shadow-md shadow-emerald-600/20 flex items-center gap-2 transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Saving Changes...' : 'Publish Inventory Update'}
          </button>
        </div>

        {/* Inventory Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {bloodGroups.map((bg) => {
            const item = inventory[bg];
            return (
              <div
                key={bg}
                className={`p-5 rounded-2xl border transition-all ${
                  item.units === 0
                    ? 'bg-red-50/50 border-red-200'
                    : item.units <= 3
                    ? 'bg-amber-50/50 border-amber-200'
                    : 'bg-slate-50/80 border-slate-200'
                }`}
              >
                <div className="flex justify-between items-center mb-3">
                  <span className="w-10 h-10 rounded-xl bg-blood-600 text-white font-black text-sm flex items-center justify-center font-display shadow-2xs">
                    {bg}
                  </span>
                  <span
                    className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase ${
                      item.status === 'AVAILABLE'
                        ? 'bg-emerald-100 text-emerald-800'
                        : item.status === 'CRITICAL'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {item.status.replaceAll('_', ' ')}
                  </span>
                </div>

                <div className="flex justify-between items-center my-4">
                  <span className="text-xs font-bold text-slate-500 uppercase">Units Available:</span>
                  <span className="text-3xl font-black text-slate-900 font-display">{item.units}</span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleUnitChange(bg, -1)}
                    className="flex-1 py-2.5 bg-white hover:bg-slate-100 text-slate-700 font-black rounded-xl border border-slate-200 flex items-center justify-center transition-colors shadow-2xs"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleUnitChange(bg, 1)}
                    className="flex-1 py-2.5 bg-white hover:bg-slate-100 text-slate-700 font-black rounded-xl border border-slate-200 flex items-center justify-center transition-colors shadow-2xs"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
