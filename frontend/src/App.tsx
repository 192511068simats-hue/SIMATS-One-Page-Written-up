import { useState, useEffect } from 'react';
import { FormWizard } from './components/FormWizard';
import { AuthScreen } from './components/AuthScreen';
import './index.css';

interface Profile {
  studentName: string;
  registerNumber: string;
  email: string;
}

function App() {
  const [authState, setAuthState] = useState<'loading' | 'setup' | 'login' | 'authenticated'>('loading');
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    // Check local storage for initial setup and session status
    try {
      const savedProfileStr = localStorage.getItem('simats_profile');
      const isSessionActive = localStorage.getItem('simats_session_active') === 'true';

      if (!savedProfileStr) {
        setAuthState('setup');
      } else {
        const parsedProfile = JSON.parse(savedProfileStr);
        setProfile(parsedProfile);
        if (isSessionActive) {
          setAuthState('authenticated');
        } else {
          setAuthState('login');
        }
      }
    } catch (err) {
      console.error('Failed to initialize auth state:', err);
      setAuthState('setup');
    }
  }, []);

  const handleAuthSuccess = (newProfile: Profile) => {
    setProfile(newProfile);
    setAuthState('authenticated');
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem('simats_session_active');
      setAuthState('login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const handleUpdateProfile = (updatedDetails: { studentName: string; registerNumber: string }) => {
    if (!profile) return;
    try {
      const updatedProfile = {
        ...profile,
        ...updatedDetails,
      };
      localStorage.setItem('simats_profile', JSON.stringify(updatedProfile));
      setProfile(updatedProfile);
    } catch (err) {
      console.error('Failed to update permanent profile:', err);
    }
  };

  if (authState === 'loading') {
    return (
      <div className="w-full min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] dark:bg-[#0A0D14] relative overflow-hidden">
        {/* Ambient background glows */}
        <div className="bg-glow-blobs">
          <div className="bg-glow-1" />
          <div className="bg-glow-2" />
        </div>
        <div className="relative z-10 flex flex-col items-center gap-4">
          <svg className="animate-spin h-10 w-10 text-[#5B5FEF]" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest animate-pulse">
            Loading Studio...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen relative overflow-hidden bg-[#F8FAFC] dark:bg-[#0A0D14]">
      {/* Ambient background glows */}
      <div className="bg-glow-blobs">
        <div className="bg-glow-1" />
        <div className="bg-glow-2" />
        <div className="bg-glow-3" />
      </div>

      {authState === 'authenticated' && profile ? (
        <FormWizard 
          profile={profile} 
          onLogout={handleLogout} 
          onUpdateProfile={handleUpdateProfile} 
        />
      ) : (
        <AuthScreen 
          onAuthSuccess={handleAuthSuccess} 
          isFirstTime={authState === 'setup'} 
        />
      )}
    </div>
  );
}

export default App;
