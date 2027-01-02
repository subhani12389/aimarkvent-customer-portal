import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  DEMO_CUSTOMER_PROFILE,
  DEMO_STAFF_USER_PROFILE,
  DEMO_VENDOR_USER_PROFILE,
} from '../lib/sampleData';
import type { CustomerSegment, Language, UserProfile, UserRole } from '../types';

const DEMO_SESSION_KEY = 'aimarkvent_demo_session_v1';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isDemoMode: boolean;
  isSupabaseReady: boolean;
  signInDemo: (role: 'customer' | 'vendor' | 'staff') => void;
  switchDemoRole: (role: 'customer' | 'vendor' | 'staff') => void;
  updateProfile: (updates: {
    fullName: string;
    customerSegment?: CustomerSegment;
    organisationName?: string;
    phone?: string;
    email?: string;
    preferredLanguage: Language;
  }) => Promise<{ error?: string }>;
  sendPhoneOtp: (phoneE164: string) => Promise<{ error?: string }>;
  verifyPhoneOtp: (phoneE164: string, token: string, fullName?: string) => Promise<{ error?: string }>;
  signInWithEmail: (email: string, password: string) => Promise<{ error?: string }>;
  registerWithEmail: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{ error?: string; message?: string }>;
  recoverAccount: (email: string) => Promise<{ error?: string; message?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readSavedDemoSession(): UserProfile | null {
  try {
    const raw = localStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile;
    return parsed?.id ? parsed : null;
  } catch {
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadSupabaseProfile = useCallback(async (uid: string, fallbackEmail?: string, fallbackPhone?: string) => {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('profiles')
      .select('id, role, full_name, phone, email, preferred_language, consent_accepted_at')
      .eq('id', uid)
      .maybeSingle();

    if (error || !data) {
      return {
        id: uid,
        role: 'customer' as UserRole,
        fullName: fallbackEmail?.split('@')[0] || fallbackPhone || 'Customer',
        email: fallbackEmail,
        phone: fallbackPhone,
        preferredLanguage: 'en' as const,
        isDemo: false,
      };
    }

    let vendorId: string | undefined;
    if (data.role === 'vendor') {
      const { data: vp } = await supabase
        .from('vendor_profiles')
        .select('id')
        .eq('user_id', uid)
        .maybeSingle();
      vendorId = vp?.id;
    }

    return {
      id: data.id,
      role: data.role as UserRole,
      fullName: data.full_name,
      phone: data.phone ?? fallbackPhone,
      email: data.email ?? fallbackEmail,
      preferredLanguage: (data.preferred_language === 'te' ? 'te' : 'en') as 'en' | 'te',
      consentAcceptedAt: data.consent_accepted_at ?? undefined,
      vendorId,
      isDemo: false,
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session?.user && active) {
          const profile = await loadSupabaseProfile(
            data.session.user.id,
            data.session.user.email,
            data.session.user.phone
          );
          if (active) setUser(profile);
        } else {
          // Allow explicit demo preview even when Supabase keys are present
          const demo = readSavedDemoSession();
          if (active && demo) setUser(demo);
        }

        const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
          if (!active) return;
          if (session?.user) {
            localStorage.removeItem(DEMO_SESSION_KEY);
            const profile = await loadSupabaseProfile(
              session.user.id,
              session.user.email,
              session.user.phone
            );
            if (active) setUser(profile);
          } else {
            const demo = readSavedDemoSession();
            if (active) setUser(demo);
          }
        });

        if (active) setLoading(false);
        return () => {
          active = false;
          sub.subscription.unsubscribe();
        };
      }

      const demo = readSavedDemoSession() ?? { ...DEMO_CUSTOMER_PROFILE, isDemo: true };
      if (active) {
        setUser(demo);
        setLoading(false);
      }
      return undefined;
    }

    init();
    return () => {
      active = false;
    };
  }, [loadSupabaseProfile]);

  const signInDemo = useCallback((role: 'customer' | 'vendor' | 'staff') => {
    const profile =
      role === 'vendor'
        ? DEMO_VENDOR_USER_PROFILE
        : role === 'staff'
          ? DEMO_STAFF_USER_PROFILE
          : DEMO_CUSTOMER_PROFILE;
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(profile));
    setUser(profile);
  }, []);

  const switchDemoRole = useCallback((role: 'customer' | 'vendor' | 'staff') => {
    const profile =
      role === 'vendor'
        ? DEMO_VENDOR_USER_PROFILE
        : role === 'staff'
          ? DEMO_STAFF_USER_PROFILE
          : DEMO_CUSTOMER_PROFILE;
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(profile));
    setUser(profile);
  }, []);

  const updateProfile = useCallback(
    async (updates: {
      fullName: string;
      customerSegment?: CustomerSegment;
      organisationName?: string;
      phone?: string;
      email?: string;
      preferredLanguage: Language;
    }) => {
      if (!user) return { error: 'You are signed out. Please sign in and try again.' };
      if (isSupabaseConfigured && supabase && !user.isDemo) {
        const { error } = await supabase
          .from('profiles')
          .update({
            full_name: updates.fullName,
            phone: updates.phone || null,
            email: updates.email || null,
            preferred_language: updates.preferredLanguage,
          })
          .eq('id', user.id);
        if (error) return { error: error.message };
      }

      const next: UserProfile = {
        ...user,
        fullName: updates.fullName,
        customerSegment: updates.customerSegment,
        organisationName: updates.organisationName,
        phone: updates.phone,
        email: updates.email,
        preferredLanguage: updates.preferredLanguage,
      };
      if (next.isDemo) {
        localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(next));
      }
      setUser(next);
      return {};
    },
    [user]
  );

  const sendPhoneOtp = useCallback(async (phoneE164: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithOtp({ phone: phoneE164 });
      if (error) return { error: error.message };
      return {};
    }
    // Demo mode simulates sending OTP locally
    return {};
  }, []);

  const verifyPhoneOtp = useCallback(
    async (phoneE164: string, token: string, fullName?: string) => {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.verifyOtp({
          phone: phoneE164,
          token,
          type: 'sms',
        });
        if (error) return { error: error.message };
        if (data.user) {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            full_name: fullName?.trim() || 'Customer',
            phone: phoneE164,
            consent_accepted_at: new Date().toISOString(),
          });
        }
        return {};
      }

      if (token.trim() !== '123456') {
        return { error: 'Please enter 123456 as the OTP in demo mode.' };
      }

      const profile: UserProfile = {
        ...DEMO_CUSTOMER_PROFILE,
        fullName: fullName?.trim() || DEMO_CUSTOMER_PROFILE.fullName,
        phone: phoneE164,
        consentAcceptedAt: new Date().toISOString(),
        isDemo: true,
      };
      localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(profile));
      setUser(profile);
      return {};
    },
    []
  );

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      return {};
    }
    const profile: UserProfile = {
      ...DEMO_CUSTOMER_PROFILE,
      email,
      isDemo: true,
    };
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(profile));
    setUser(profile);
    return {};
  }, []);

  const registerWithEmail = useCallback(
    async (email: string, password: string, fullName: string) => {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
          },
        });
        if (error) return { error: error.message };
        if (data.user) {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            role: 'customer',
            full_name: fullName,
            email,
            consent_accepted_at: new Date().toISOString(),
          });
        }
        return {
          message: 'Account created! Check your email to confirm it.',
        };
      }

      const profile: UserProfile = {
        ...DEMO_CUSTOMER_PROFILE,
        fullName: fullName.trim() || DEMO_CUSTOMER_PROFILE.fullName,
        email,
        consentAcceptedAt: new Date().toISOString(),
        isDemo: true,
      };
      localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(profile));
      setUser(profile);
      return {};
    },
    []
  );

  const recoverAccount = useCallback(async (email: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) return { error: error.message };
    }
    return {};
  }, []);

  const signOut = useCallback(async () => {
    localStorage.removeItem(DEMO_SESSION_KEY);
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
  }, []);

  const isDemoMode = !isSupabaseConfigured || Boolean(user?.isDemo);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode,
        isSupabaseReady: isSupabaseConfigured,
        signInDemo,
        switchDemoRole,
        updateProfile,
        sendPhoneOtp,
        verifyPhoneOtp,
        signInWithEmail,
        registerWithEmail,
        recoverAccount,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
