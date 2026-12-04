import React, { useState, useEffect, useCallback } from 'react';
import { Search, MapPin, ShieldCheck, Clock, PhoneCall, Building2, UserCheck, AlertTriangle, Filter, CheckCircle2, AlertCircle } from 'lucide-react';
import type { BloodGroupType, District, City, MatchDonorResult, MatchBloodBankResult } from '../types';
import { api } from '../services/api';
import { useAuth } from '../context/useAuth';

interface FindBloodPageProps {
  initialBloodGroup?: BloodGroupType;
  onNavigate: (view: string, params?: Record<string, any>) => void;
  onOpenEmergency: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

export const FindBloodPage: React.FC<FindBloodPageProps> = ({
  initialBloodGroup = 'O+',
  onOpenEmergency,
  onOpenAuth
}) => {
  const { user } = useAuth();

  const [bloodGroup, setBloodGroup] = useState<BloodGroupType>(initialBloodGroup);
  const [districts, setDistricts] = useState<District[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState<string>('Salem');
  const [cities, setCities] = useState<City[]>([]);
  const [selectedCity, setSelectedCity] = useState<string>('');

  const [donors, setDonors] = useState<MatchDonorResult[]>([]);
  const [bloodBanks, setBloodBanks] = useState<MatchBloodBankResult[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'all' | 'donors' | 'bloodbanks'>('all');
  const [contactSuccess, setContactSuccess] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [connectingDonorId, setConnectingDonorId] = useState<number | null>(null);

  useEffect(() => {
    setBloodGroup(initialBloodGroup);
  }, [initialBloodGroup]);

  // Load Tamil Nadu districts on mount
  useEffect(() => {
    api.locations.getDistricts('Tamil Nadu')
      .then((data) => setDistricts(data))
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Failed to load districts.'));
  }, []);

  // Fetch cities when district changes
  useEffect(() => {
    setSelectedCity('');
    if (selectedDistrict) {
      api.locations.getCities(undefined, selectedDistrict)
        .then((data) => setCities(data))
        .catch(() => setCities([]));
    } else {
      setCities([]);
    }
  }, [selectedDistrict]);

  const executeSearch = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const data = await api.matching.findMatches(bloodGroup, selectedDistrict, selectedCity);
      setDonors(data.donor_matches || []);
      setBloodBanks(data.blood_bank_matches || []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to fetch matching results.');
    } finally {
      setIsLoading(false);
    }
  }, [bloodGroup, selectedDistrict, selectedCity]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactSuccess(null);
    await executeSearch();
  };

  useEffect(() => {
    void executeSearch();
  }, [executeSearch]);

  const bloodGroups: BloodGroupType[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  const handleRequestConnect = async (donor: MatchDonorResult) => {
    if (!user) {
      onOpenAuth('login');
      return;
    }

    setErrorMsg(null);
    setContactSuccess(null);
    setConnectingDonorId(donor.donor_id);
    try {
      await api.matching.requestConnection(donor.donor_id, bloodGroup);
      setContactSuccess(
        `Connection request sent to ${donor.display_name}. They have received an in-app notification and you will be notified when they respond.`
      );
      setTimeout(() => setContactSuccess(null), 6000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send connection request.');
    } finally {
      setConnectingDonorId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner & Quick Emergency */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900 text-white p-7 rounded-3xl shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blood-600/10 blur-[80px] rounded-full pointer-events-none"></div>

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blood-500/20 text-blood-300 text-[11px] font-extrabold rounded-full uppercase tracking-wider mb-2 border border-blood-500/30">
            Location-Aware Matching
          </div>
          <h1 className="text-3xl font-black font-display flex items-center gap-2">
            <span>Find Blood in Tamil Nadu</span>
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Search active donors and hospital inventories matched by district proximity and medical blood compatibility.
          </p>
        </div>

        <button
          onClick={onOpenEmergency}
          className="relative z-10 px-6 py-3 bg-gradient-to-r from-red-600 via-blood-600 to-rose-700 hover:from-red-700 hover:to-rose-800 text-white font-extrabold text-xs uppercase tracking-wider rounded-full shadow-lg flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 text-amber-300" />
          <span>Need Emergency Request?</span>
        </button>
      </div>

      {/* SEARCH / FILTER PANEL */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/90 shadow-xs space-y-6">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
          <Filter className="w-4 h-4 text-blood-600" />
          <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">Search Filters</h2>
        </div>

        <form onSubmit={handleSearch} className="space-y-6">
          {/* Blood Group Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider">Select Required Blood Group</label>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {bloodGroups.map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => setBloodGroup(group)}
                  className={`py-3.5 rounded-2xl font-black text-sm transition-all text-center ${
                    bloodGroup === group
                      ? 'bg-blood-600 text-white shadow-md shadow-blood-600/30 ring-2 ring-blood-500 font-display'
                      : 'bg-slate-100/80 text-slate-700 hover:bg-slate-200 font-display'
                  }`}
                >
                  {group}
                </button>
              ))}
            </div>
          </div>

          {/* Location Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Tamil Nadu District</label>
              <div className="relative">
                <select
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200/90 rounded-2xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blood-500 focus:outline-none appearance-none"
                >
                  <option value="">All Tamil Nadu Districts</option>
                  {districts.map((d) => (
                    <option key={d.id} value={d.name}>{d.name}</option>
                  ))}
                </select>
                <MapPin className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">City / Area (Optional)</label>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200/90 rounded-2xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blood-500 focus:outline-none"
              >
                <option value="">All Cities in {selectedDistrict || 'District'}</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.name}>{c.name} {c.area_name && c.area_name !== c.name ? `(${c.area_name})` : ''}</option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full py-3 bg-blood-600 hover:bg-blood-700 text-white font-extrabold text-xs rounded-2xl shadow-md shadow-blood-600/20 transition-all flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" />
                Find Matching Blood
              </button>
            </div>
          </div>
        </form>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-bold flex items-center gap-2.5 shadow-xs">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {contactSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center gap-2.5 shadow-xs animate-in fade-in">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{contactSuccess}</span>
        </div>
      )}

      {/* FILTER TABS */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-3">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'all' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200/60'
            }`}
          >
            All Results ({donors.length + bloodBanks.length})
          </button>
          <button
            onClick={() => setActiveTab('donors')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'donors' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200/60'
            }`}
          >
            Individual Donors ({donors.length})
          </button>
          <button
            onClick={() => setActiveTab('bloodbanks')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'bloodbanks' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200/60'
            }`}
          >
            Hospitals & Blood Banks ({bloodBanks.length})
          </button>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Matches for <span className="font-extrabold text-blood-600 font-display">{bloodGroup}</span> in <span className="font-bold text-slate-800">{selectedCity ? `${selectedCity}, ` : ''}{selectedDistrict || 'Tamil Nadu'}</span>
        </div>
      </div>

      {/* RESULTS LIST */}
      {isLoading ? (
        <div className="text-center py-20 text-slate-400 space-y-3">
          <div className="w-8 h-8 border-4 border-blood-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs font-bold text-slate-500">Running location-aware donor matching engine...</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* SECTION 1: HOSPITALS & BLOOD BANKS */}
          {(activeTab === 'all' || activeTab === 'bloodbanks') && bloodBanks.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-xs font-extrabold uppercase text-slate-500 tracking-wider flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-600" />
                Verified Hospital & Blood Bank Inventories
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {bloodBanks.map((item) => (
                  <div key={item.inventory_id} className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:border-emerald-300 transition-all space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="inline-block text-[10px] font-extrabold px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full uppercase tracking-wider">
                          {item.organization_type}
                        </span>
                        <h4 className="text-base font-bold text-slate-900 mt-1.5">{item.organization_name}</h4>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" /> {item.district_name}, Tamil Nadu
                        </p>
                      </div>
                      <div className="text-right bg-blood-50/80 px-3.5 py-2 rounded-2xl border border-blood-100">
                        <span className="text-2xl font-black text-blood-600 font-display block leading-none">{item.blood_group}</span>
                        <p className="text-[11px] font-bold text-emerald-600 mt-1">{item.units_available} units available</p>
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-3 border-t border-slate-100 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Updated: <strong className="text-slate-700">{item.last_updated_human}</strong></span>
                      </div>
                      <a
                        href={`tel:${item.emergency_helpline || item.phone}`}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs transition-colors"
                      >
                        <PhoneCall className="w-3.5 h-3.5" /> Call Helpline
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SECTION 2: INDIVIDUAL DONORS */}
          {(activeTab === 'all' || activeTab === 'donors') && (
            <div className="space-y-4">
              <h3 className="text-xs font-extrabold uppercase text-slate-500 tracking-wider flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blood-600" />
                Available Matching Donors ({donors.length})
              </h3>

              {donors.length === 0 ? (
                <div className="p-10 bg-white rounded-3xl border border-slate-200/90 text-center text-slate-500 space-y-3 shadow-xs">
                  <p className="text-sm font-bold text-slate-800">No direct donor matches found in {selectedDistrict || 'Tamil Nadu'} for {bloodGroup} right now.</p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">You can post an emergency request to dispatch immediate notifications to compatible donors in your district.</p>
                  <button
                    onClick={onOpenEmergency}
                    className="mt-2 px-6 py-3 bg-blood-600 text-white font-extrabold text-xs rounded-2xl shadow-md hover:bg-blood-700 transition-colors"
                  >
                    Post Emergency Request Now
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {donors.map((donor) => (
                    <div key={donor.donor_id} className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:border-blood-300 hover:shadow-md transition-all flex flex-col justify-between space-y-5">
                      <div className="space-y-3">
                        <div className="flex justify-between items-start">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-2xl bg-blood-100 text-blood-700 font-black text-sm flex items-center justify-center font-display shadow-2xs">
                              {donor.blood_group}
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-slate-900">{donor.display_name}</h4>
                              <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3.5 h-3.5 text-slate-400" /> {donor.city_name ? `${donor.city_name}, ${donor.district_name}` : donor.district_name}
                              </p>
                            </div>
                          </div>
                          {donor.verification_status === 'VERIFIED' && (
                            <span className="text-emerald-600 bg-emerald-50 p-1.5 rounded-full border border-emerald-200/60" title="Verified Donor">
                              <ShieldCheck className="w-4 h-4" />
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs">
                        <div className="flex justify-between text-slate-600">
                          <span className="text-[11px] font-medium">Availability:</span>
                          <span className="font-bold text-emerald-600 flex items-center gap-1 text-[11px]">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            Available
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span className="text-[11px] font-medium">Match Score:</span>
                          <span className="font-extrabold text-blood-600 text-[11px]">{donor.match_score} pts</span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleRequestConnect(donor)}
                        disabled={connectingDonorId === donor.donor_id}
                        className="w-full py-2.5 bg-blood-50 hover:bg-blood-100 text-blood-700 font-extrabold text-xs rounded-xl border border-blood-200/70 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {connectingDonorId === donor.donor_id
                          ? 'Sending...'
                          : user
                          ? 'Request Connection'
                          : 'Sign In to Connect'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
