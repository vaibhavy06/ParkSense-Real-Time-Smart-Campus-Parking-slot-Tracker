import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'STUDENT' | 'FACULTY' | 'GUARD' | 'ADMIN';
  vehicleNo: string | null;
  createdAt: string;
}

interface AuthState {
  user: UserProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  setAuth: (user: UserProfile, token: string) => void;
  updateUser: (user: Partial<UserProfile>) => void;
  clearAuth: () => void;
}

const LOGGED_OUT = { user: null, token: null, isAuthenticated: false } as const;

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      ...LOGGED_OUT,
      setAuth: (user, token) => set({ user, token, isAuthenticated: true }),
      updateUser: (updatedFields) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updatedFields } : null,
        })),
      clearAuth: () => set({ ...LOGGED_OUT }),
    }),
    {
      name: 'parksense-auth',
      version: 1,
      // v0 stored a fake authenticated admin session — purge it on upgrade
      migrate: (persisted: any) => {
        if (persisted && persisted.token === 'mock_jwt_token_parksense_demo') {
          return { ...LOGGED_OUT } as any;
        }
        return persisted;
      },
    }
  )
);
