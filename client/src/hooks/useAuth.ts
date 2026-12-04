import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../utils/api';
import { useAuthStore, UserProfile } from '../store/authStore';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export const useAuth = () => {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { setAuth, clearAuth, user, isAuthenticated } = useAuthStore();

  // Fetch current user details on initialization
  const meQuery = useQuery({
    queryKey: ['me'],
    queryFn: () => apiFetch('/auth/me'),
    enabled: isAuthenticated, // only query if we think we are logged in
    retry: false,
  });

  useEffect(() => {
    if (meQuery.error) {
      // A real 401 means the token is invalid/expired — drop the session.
      // Network/server errors keep the session so users aren't logged out on blips.
      const msg = (meQuery.error as Error)?.message || '';
      if (msg.includes('Unauthorized')) {
        clearAuth();
      } else {
        console.warn('Failed to sync auth with server, keeping session');
      }
    } else if (meQuery.data) {
      // Sync user data
      useAuthStore.getState().updateUser(meQuery.data);
    }
  }, [meQuery.data, meQuery.error]);

  // Login Mutation
  const loginMutation = useMutation({
    mutationFn: (credentials: any) =>
      apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),
    onSuccess: (data) => {
      setAuth(data.user, data.token);
      queryClient.invalidateQueries({ queryKey: ['me'] });
      
      // Role-based redirection
      if (data.user.role === 'ADMIN') router.push('/admin');
      else if (data.user.role === 'GUARD') router.push('/guard');
      else router.push('/map');
    },
  });

  // Google Login Mutation
  const googleLoginMutation = useMutation({
    mutationFn: (payload: { token?: string; profile?: any }) =>
      apiFetch('/auth/google', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => {
      setAuth(data.user, data.token);
      queryClient.invalidateQueries({ queryKey: ['me'] });
      
      // Role-based redirection
      if (data.user.role === 'ADMIN') router.push('/admin');
      else if (data.user.role === 'GUARD') router.push('/guard');
      else router.push('/map');
    },
  });

  // Send OTP Mutation
  const sendOtpMutation = useMutation({
    mutationFn: (phone: string) =>
      apiFetch('/auth/otp/send', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      }),
  });

  // Verify OTP Mutation
  const verifyOtpMutation = useMutation({
    mutationFn: (payload: { phone: string; code: string }) =>
      apiFetch('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => {
      setAuth(data.user, data.token);
      queryClient.invalidateQueries({ queryKey: ['me'] });
      
      // Role-based redirection
      if (data.user.role === 'ADMIN') router.push('/admin');
      else if (data.user.role === 'GUARD') router.push('/guard');
      else router.push('/map');
    },
  });

  // Guest Login Mutation
  const guestLoginMutation = useMutation({
    mutationFn: () =>
      apiFetch('/auth/guest', {
        method: 'POST',
      }),
    onSuccess: (data) => {
      setAuth(data.user, data.token);
      queryClient.invalidateQueries({ queryKey: ['me'] });
      router.push('/map');
    },
  });

  // Register Mutation
  const registerMutation = useMutation({
    mutationFn: (fields: any) =>
      apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify(fields),
      }),
    onSuccess: (data) => {
      setAuth(data.user, data.token);
      queryClient.invalidateQueries({ queryKey: ['me'] });
      router.push('/map');
    },
  });

  // Logout Mutation
  const logoutMutation = useMutation({
    mutationFn: () =>
      apiFetch('/auth/logout', {
        method: 'POST',
      }),
    onSuccess: () => {
      clearAuth();
      queryClient.clear(); // Clear all cached data
      router.push('/login');
    },
  });

  return {
    user,
    isAuthenticated,
    isLoading: meQuery.isLoading,
    isLoggingIn: loginMutation.isPending,
    isGoogleLoggingIn: googleLoginMutation.isPending,
    isSendingOtp: sendOtpMutation.isPending,
    isVerifyingOtp: verifyOtpMutation.isPending,
    isGuestLoggingIn: guestLoginMutation.isPending,
    isRegistering: registerMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
    loginError: loginMutation.error as Error | null,
    googleLoginError: googleLoginMutation.error as Error | null,
    registerError: registerMutation.error as Error | null,
    otpError: sendOtpMutation.error as Error | null,
    verifyOtpError: verifyOtpMutation.error as Error | null,
    login: loginMutation.mutateAsync,
    googleLogin: googleLoginMutation.mutateAsync,
    sendOtp: sendOtpMutation.mutateAsync,
    verifyOtp: verifyOtpMutation.mutateAsync,
    guestLogin: guestLoginMutation.mutateAsync,
    register: registerMutation.mutateAsync,
    logout: logoutMutation.mutateAsync,
    refetchMe: meQuery.refetch,
  };
};
