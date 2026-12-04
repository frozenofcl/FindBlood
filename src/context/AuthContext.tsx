import React, { useState, useEffect, useCallback } from 'react';
import type { User, DonorProfile } from '../types';
import { api, type RegisterPayload } from '../services/api';
import { supabase } from '../lib/supabase';
import { AuthContext } from './authContextDef';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [donorProfile, setDonorProfile] = useState<DonorProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(false);

  const fetchProfileData = useCallback(async (userObj: User) => {
    if (userObj.role === 'DONOR') {
      try {
        const dp = await api.donors.getProfile();
        setDonorProfile(dp);
      } catch {
        setDonorProfile(null);
      }
    } else {
      setDonorProfile(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setUser(null);
        setDonorProfile(null);
        return;
      }

      const u = await api.auth.me();
      setUser(u);
      await fetchProfileData(u);
    } catch {
      setUser(null);
      setDonorProfile(null);
    } finally {
      setIsLoading(false);
    }
  }, [fetchProfileData]);

  useEffect(() => {
    refreshUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      if (event === 'SIGNED_OUT' || !session) {
        setUser(null);
        setDonorProfile(null);
        setIsLoading(false);
        return;
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        void refreshUser();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [refreshUser]);

  const login = async (credentials: { email: string; password: string }) => {
    setIsLoading(true);
    try {
      const data = await api.auth.login(credentials);
      setUser(data.user);
      await fetchProfileData(data.user);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData: RegisterPayload) => {
    setIsLoading(true);
    try {
      const data = await api.auth.register(userData);
      if (data.user) {
        setUser(data.user);
        await fetchProfileData(data.user);
      }
      return {
        needsEmailConfirmation: data.needsEmailConfirmation,
        message: data.message,
      };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    await api.auth.logout();
    setUser(null);
    setDonorProfile(null);
  };

  const updateDonorProfileState = (profile: DonorProfile | null) => {
    setDonorProfile(profile);
  };

  const clearPasswordRecovery = () => {
    setIsPasswordRecovery(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        donorProfile,
        isAuthenticated: !!user,
        isLoading,
        isPasswordRecovery,
        clearPasswordRecovery,
        login,
        register,
        logout,
        refreshUser,
        updateDonorProfileState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
