import { createContext } from 'react';
import type { User, DonorProfile } from '../types';
import type { RegisterPayload } from '../services/api';

export interface AuthContextType {
  user: User | null;
  donorProfile: DonorProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isPasswordRecovery: boolean;
  clearPasswordRecovery: () => void;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  register: (
    userData: RegisterPayload
  ) => Promise<{ needsEmailConfirmation: boolean; message: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateDonorProfileState: (profile: DonorProfile | null) => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
