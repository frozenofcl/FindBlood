import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  MapPin,
  Calendar,
  Award,
  ThumbsUp,
  Plus,
  UserPlus,
} from 'lucide-react';
import { BloodDropIcon } from '../components/BloodDropIcon';
import { useAuth } from '../context/useAuth';
import type {
  DonorProfile,
  BloodRequest,
  DonationRecord,
  AvailabilityStatus,
  ConnectionRequestItem,
  BloodGroupType,
  District,
} from '../types';
import { api } from '../services/api';

interface DonorDashboardProps {
  onNavigate: (view: string) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

const BLOOD_GROUPS: BloodGroupType[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const DonorDashboard: React.FC<DonorDashboardProps> = ({ onOpenAuth }) => {
  const { user, donorProfile, updateDonorProfileState } = useAuth();

  const [profile, setProfile] = useState<DonorProfile | null>(donorProfile);
  const [matchingRequests, setMatchingRequests] = useState<BloodRequest[]>([]);
  const [donationHistory, setDonationHistory] = useState<DonationRecord[]>([]);
  const [connectionRequests, setConnectionRequests] = useState<ConnectionRequestItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [responseMsg, setResponseMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Onboarding form if donor user has no donor_profile yet
  const [districts, setDistricts] = useState<District[]>([]);
  const [setupBloodGroup, setSetupBloodGroup] = useState<BloodGroupType>('O+');
  const [setupDistrictId, setSetupDistrictId] = useState<number>(0);

  // Log donation modal/inline form
  const [showLogForm, setShowLogForm] = useState<boolean>(false);
  const [logHospital, setLogHospital] = useState<string>('');
  const [logDate, setLogDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [logUnits, setLogUnits] = useState<number>(1);

  useEffect(() => {
    setProfile(donorProfile);
  }, [donorProfile]);

  const loadDashboardData = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const profData = await api.donors.getProfile();
      setProfile(profData);
      updateDonorProfileState(profData);

      if (!profData) {
        const distList = await api.locations.getDistricts('Tamil Nadu');
        setDistricts(distList);
        if (distList.length > 0) setSetupDistrictId(distList[0].id);
        return;
      }

      const [matchData, histData, connData] = await Promise.all([
        api.requests.getRequests({ blood_group: profData.blood_group }),
        api.donors.getRecords(),
        api.donors.getConnectionRequests(),
      ]);

      setMatchingRequests(matchData.filter((req) => req.requester_id !== user.id));
      setDonationHistory(histData);
      setConnectionRequests(connData);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load donor dashboard.');
    } finally {
      setIsLoading(false);
    }
  }, [user, updateDonorProfileState]);

  useEffect(() => {
    if (user && user.role === 'DONOR') {
      void loadDashboardData();
    } else {
      setIsLoading(false);
    }
  }, [user, loadDashboardData]);

  const handleCreateDonorProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setupDistrictId) return;
    setErrorMsg(null);
    try {
      const created = await api.donors.createProfile({
        blood_group: setupBloodGroup,
        district_id: setupDistrictId,
      });
      setProfile(created);
      updateDonorProfileState(created);
      await loadDashboardData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create donor profile.');
    }
  };

  const handleStatusChange = async (newStatus: AvailabilityStatus) => {
    setErrorMsg(null);
    try {
      const updated = await api.donors.updateProfile({ availability_status: newStatus });
      setProfile(updated);
      updateDonorProfileState(updated);
      setResponseMsg(`Availability updated to ${newStatus.replace(/_/g, ' ')}`);
      setTimeout(() => setResponseMsg(null), 4000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update availability status.');
    }
  };

  const handleDonorResponse = async (requestId: number, responseType: 'CAN_HELP' | 'NOT_AVAILABLE') => {
    setErrorMsg(null);
    try {
      await api.requests.respond(
        requestId,
        responseType,
        responseType === 'CAN_HELP' ? 'I am available to donate' : 'Not available right now'
      );
      setResponseMsg(responseType === 'CAN_HELP' ? 'Thank you! Your willingness to help has been sent.' : 'Response noted.');
      await loadDashboardData();
      setTimeout(() => setResponseMsg(null), 5000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to submit response.');
    }
  };

  const handleConnectionDecision = async (id: number, decision: 'ACCEPTED' | 'DECLINED') => {
    setErrorMsg(null);
    try {
      await api.donors.respondConnectionRequest(id, decision);
      setResponseMsg(`Connection request ${decision.toLowerCase()}.`);
      await loadDashboardData();
      setTimeout(() => setResponseMsg(null), 4000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to respond to connection request.');
    }
  };

  const handleLogDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setErrorMsg(null);
    try {
      await api.donors.addRecord({
        donor_id: profile.id,
        hospital_name: logHospital,
        donation_date: logDate,
        units_donated: logUnits,
      });
      setLogHospital('');
      setShowLogForm(false);
      setResponseMsg('Donation record saved and total count updated!');
      await loadDashboardData();
      setTimeout(() => setResponseMsg(null), 4000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to log donation record.');
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto py-20 text-center space-y-4 px-4">
        <h2 className="text-2xl font-black text-slate-900 font-display">Donor Dashboard</h2>
        <p className="text-xs text-slate-500">Log in to view active blood requests matching your blood group & manage availability.</p>
        <button onClick={() => onOpenAuth('login')} className="px-6 py-3 bg-blood-600 text-white font-extrabold text-xs rounded-2xl shadow-md">
          Log In as Donor
        </button>
      </div>
    );
  }

  if (!isLoading && user.role === 'DONOR' && !profile) {
    return (
      <div className="max-w-md mx-auto py-16 px-4">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-5">
          <h2 className="text-xl font-black text-slate-900 font-display">Complete Your Donor Profile</h2>
          <p className="text-xs text-slate-500">Select your blood group and Tamil Nadu district to start receiving matching requests.</p>
          {errorMsg && <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-700">{errorMsg}</div>}
          <form onSubmit={handleCreateDonorProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Blood Group *</label>
              <select
                value={setupBloodGroup}
                onChange={(e) => setSetupBloodGroup(e.target.value as BloodGroupType)}
                className="w-full px-4 py-3 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">District *</label>
              <select
                value={setupDistrictId}
                onChange={(e) => setSetupDistrictId(Number(e.target.value))}
                className="w-full px-4 py-3 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="w-full py-3.5 bg-blood-600 hover:bg-blood-700 text-white font-extrabold text-xs rounded-2xl">
              Save Donor Profile
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* DONOR HERO BANNER */}
      <div className="bg-slate-900 text-white p-8 rounded-3xl shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden border border-slate-800">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blood-600/10 blur-[80px] rounded-full pointer-events-none"></div>

        <div className="flex items-center gap-4 relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blood-700 to-blood-500 text-white flex items-center justify-center font-black text-2xl shadow-lg font-display">
            {profile?.blood_group || '—'}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-black font-display">Welcome back, {user.first_name || user.username}</h1>
              {profile?.verification_status === 'VERIFIED' ? (
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified Donor
                </span>
              ) : (
                <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                  {profile?.verification_status || 'PENDING'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 mt-1 flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-blood-400" /> {profile?.district_name || 'Tamil Nadu'}
            </p>
          </div>
        </div>

        {/* Availability Toggle */}
        <div className="bg-slate-800/80 backdrop-blur-md p-3.5 rounded-2xl border border-slate-700 space-y-2 w-full md:w-auto relative z-10">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-300 block">Your Availability Status</span>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => handleStatusChange('AVAILABLE')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all ${
                profile?.availability_status === 'AVAILABLE'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400"></span>Available</span>
            </button>
            <button
              onClick={() => handleStatusChange('TEMPORARILY_UNAVAILABLE')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all ${
                profile?.availability_status === 'TEMPORARILY_UNAVAILABLE'
                  ? 'bg-amber-600 text-white shadow-md'
                  : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400"></span>Temp. Unavailable</span>
            </button>
            <button
              onClick={() => handleStatusChange('UNAVAILABLE')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all ${
                profile?.availability_status === 'UNAVAILABLE'
                  ? 'bg-slate-600 text-white shadow-md'
                  : 'bg-slate-700/60 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-slate-400"></span>Not Available</span>
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-bold flex items-center gap-2.5">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {responseMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center gap-2.5 shadow-xs animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{responseMsg}</span>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blood-50 text-blood-600 flex items-center justify-center border border-blood-100">
            <BloodDropIcon variant="gradient" className="w-6 h-6" />
          </div>
          <div>
            <p className="text-3xl font-black text-slate-900 font-display">{profile?.total_donations || 0}</p>
            <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Donations Logged</p>
          </div>
        </div>

        <div className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-3xl font-black text-slate-900 font-display">{matchingRequests.length}</p>
            <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Matching Requests</p>
          </div>
        </div>

        <div className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xl font-black text-slate-900 font-display">{profile?.verification_status || 'PENDING'}</p>
            <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Donor Verification</p>
          </div>
        </div>

        <div className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">{profile?.last_donation_date || 'None logged'}</p>
            <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Last Recorded</p>
          </div>
        </div>
      </div>

      {/* CONNECTION REQUESTS FROM SEEKERS */}
      {connectionRequests.length > 0 && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
          <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-blood-600" />
            Direct Seeker Connection Requests ({connectionRequests.length})
          </h3>
          <div className="divide-y divide-slate-100">
            {connectionRequests.map((conn) => (
              <div key={conn.id} className="py-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">
                    Request for <span className="text-blood-600">{conn.blood_group}</span> blood
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {new Date(conn.created_at).toLocaleString()} • Status: <strong>{conn.status}</strong>
                  </p>
                </div>
                {conn.status === 'PENDING' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleConnectionDecision(conn.id, 'ACCEPTED')}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => handleConnectionDecision(conn.id, 'DECLINED')}
                      className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                    >
                      Decline
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MATCHING BLOOD REQUESTS SECTION */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-base font-extrabold text-slate-900 font-display flex items-center gap-2">
            <span className="flex items-center gap-2"><BloodDropIcon variant="gradient" className="w-5 h-5" /> Active Requests Matching Your Blood Group ({profile?.blood_group || '—'})</span>
          </h2>
          <span className="text-xs text-slate-500 font-medium">Sorted by urgency</span>
        </div>

        {matchingRequests.length === 0 ? (
          <div className="p-10 bg-white rounded-3xl border border-slate-200/90 text-center text-slate-500 shadow-xs">
            <p className="text-xs font-bold text-slate-700">No active blood requests matching {profile?.blood_group} right now.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {matchingRequests.map((req) => (
              <div key={req.id} className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-xs hover:border-blood-300 transition-all flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex justify-between items-start">
                    <span
                      className={`text-[10px] font-extrabold uppercase px-3 py-1 rounded-full ${
                        req.urgency === 'EMERGENCY'
                          ? 'bg-red-100 text-red-700 border border-red-200'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {req.urgency_display}
                    </span>
                    <span className="text-2xl font-black text-blood-600 font-display">{req.blood_group}</span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mt-2">{req.patient_name}</h3>
                  <p className="text-xs text-slate-600 font-medium">
                    {req.units_required} unit(s) required at <strong className="text-slate-800">{req.hospital_name}</strong>
                  </p>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" /> {req.district_name || 'Tamil Nadu'}
                  </p>
                  {req.notes && (
                    <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-100 mt-3 italic">"{req.notes}"</p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex gap-2">
                  <button
                    onClick={() => handleDonorResponse(req.id, 'CAN_HELP')}
                    className="flex-1 py-3 bg-blood-600 hover:bg-blood-700 text-white font-extrabold text-xs rounded-xl shadow-md shadow-blood-600/20 flex items-center justify-center gap-1.5 transition-all"
                  >
                    <ThumbsUp className="w-4 h-4" /> I Can Help
                  </button>
                  <button
                    onClick={() => handleDonorResponse(req.id, 'NOT_AVAILABLE')}
                    className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all"
                  >
                    Not Available
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* DONATION HISTORY LOG */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Award className="w-4 h-4 text-blood-600" />
            Your Donation Records
          </h3>
          <button
            onClick={() => setShowLogForm((v) => !v)}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Log Donation
          </button>
        </div>

        {showLogForm && (
          <form onSubmit={handleLogDonation} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={logHospital}
              onChange={(e) => setLogHospital(e.target.value)}
              placeholder="Hospital / Blood Bank Name"
              className="sm:col-span-2 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl"
            />
            <input
              type="date"
              required
              value={logDate}
              onChange={(e) => setLogDate(e.target.value)}
              className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl"
            />
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                max={5}
                value={logUnits}
                onChange={(e) => setLogUnits(parseInt(e.target.value, 10) || 1)}
                className="w-16 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl"
              />
              <button type="submit" className="flex-1 px-3 py-2 bg-blood-600 text-white text-xs font-bold rounded-xl">
                Save
              </button>
            </div>
          </form>
        )}

        {donationHistory.length === 0 ? (
          <p className="text-xs text-slate-400 italic">No donations logged yet. Completed donations will be recorded here.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {donationHistory.map((rec) => (
              <div key={rec.id} className="py-3 flex justify-between items-center text-xs">
                <div>
                  <p className="font-bold text-slate-800">{rec.hospital_name}</p>
                  <p className="text-[11px] text-slate-400">{rec.donation_date}</p>
                </div>
                <span className="font-extrabold text-blood-600 bg-blood-50 px-3 py-1 rounded-full border border-blood-200">
                  {rec.units_donated} Unit(s)
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Medical Eligibility Banner */}
      <div className="p-4 bg-amber-50 border border-amber-200/80 rounded-2xl text-xs text-amber-900 leading-relaxed flex items-start gap-3 shadow-2xs">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <strong className="block font-extrabold">Medical Eligibility Notice:</strong>
          FindBlood matches voluntary donors with hospital requirements. Blood collection and medical screening eligibility checks are performed directly at hospital blood bank premises by registered health officers.
        </div>
      </div>
    </div>
  );
};
