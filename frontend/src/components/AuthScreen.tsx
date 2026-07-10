import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Mail, Lock, Key, AlertCircle, Sparkles, Eye, EyeOff } from 'lucide-react';

interface AuthScreenProps {
  onAuthSuccess: (profile: any) => void;
  isFirstTime: boolean;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthSuccess, isFirstTime }) => {
  const [isLogin, setIsLogin] = useState(!isFirstTime);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Sign up fields
  const [studentName, setStudentName] = useState('');
  const [registerNumber, setRegisterNumber] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Password visibility
  const [showPassword, setShowPassword] = useState(false);

  // States
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateEmail = (emailStr: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password.trim()) {
      setError('Please fill in all fields.');
      return;
    }

    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);

    // Simulate server verification
    setTimeout(() => {
      try {
        const savedProfileStr = localStorage.getItem('simats_profile');
        if (!savedProfileStr) {
          setError('No profile found. Please create a profile first.');
          setIsLoading(false);
          return;
        }

        const savedProfile = JSON.parse(savedProfileStr);
        if (savedProfile.email.toLowerCase() !== email.toLowerCase()) {
          setError('Invalid email address.');
          setIsLoading(false);
          return;
        }

        if (savedProfile.password !== password) {
          setError('Invalid password.');
          setIsLoading(false);
          return;
        }

        // Save session info
        localStorage.setItem('simats_session_active', 'true');
        localStorage.setItem('simats_remember_me', rememberMe ? 'true' : 'false');
        
        onAuthSuccess(savedProfile);
      } catch (err) {
        setError('An error occurred during login. Please try again.');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }, 1200); // Premium spinner duration
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!studentName.trim() || !registerNumber.trim() || !email.trim() || !password || !confirmPassword) {
      setError('All fields marked with * are required.');
      return;
    }

    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsLoading(true);

    // Simulate saving profile securely
    setTimeout(() => {
      try {
        const profile = {
          studentName: studentName.trim(),
          registerNumber: registerNumber.trim(),
          email: email.trim(),
          password: password,
        };

        localStorage.setItem('simats_profile', JSON.stringify(profile));
        localStorage.setItem('simats_session_active', 'true');
        localStorage.setItem('simats_remember_me', 'true');

        onAuthSuccess(profile);
      } catch (err) {
        setError('Failed to save profile. Please try again.');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }, 1500); // Setup spinner duration
  };

  const handleForgotPassword = (e: React.MouseEvent) => {
    e.preventDefault();
    alert('Password recovery is mock/local. Please re-create your profile if you forgot your credentials.');
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 relative z-10 select-none overflow-y-auto">
      <AnimatePresence mode="wait">
        <motion.div
          key={isLogin ? 'login' : 'signup'}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/50 dark:border-white/5 relative overflow-hidden"
        >
          {/* Top Shimmer Overlay */}
          <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-transparent via-[#5B5FEF] to-transparent opacity-60" />

          {/* Logo / Brand */}
          <div className="flex items-center gap-2.5 justify-center mb-6">
            <div className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/60 p-1.5 shadow-sm">
              <img
                src="/logos/simats-logo.png"
                alt="SIMATS"
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-[13px] font-black tracking-wider bg-gradient-to-r from-[#5B5FEF] via-[#8B5CF6] to-[#EC4899] bg-clip-text text-transparent uppercase leading-none">
                SIMATS Studio
              </span>
              <span className="text-[8px] font-bold text-slate-500 dark:text-slate-400 mt-1 tracking-widest leading-none">
                REPORT CREATOR PLATFORM
              </span>
            </div>
          </div>

          {/* Heading */}
          <div className="text-center mb-8">
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
              {isLogin ? 'Welcome Back' : 'Create Your Profile'}
            </h1>
            <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-1.5 font-semibold">
              {isLogin 
                ? 'Sign in to access your Report Generator' 
                : 'Set up your permanent authorship credentials to get started'
              }
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="bg-red-500/10 border border-red-500/25 rounded-2xl p-4 flex items-start gap-3 mb-6"
            >
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-red-500 font-semibold leading-relaxed">
                {error}
              </div>
            </motion.div>
          )}

          {/* Form */}
          <form onSubmit={isLogin ? handleLoginSubmit : handleSignUpSubmit} className="space-y-5">
            {!isLogin && (
              <>
                {/* Student Name */}
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder=" "
                    className="peer w-full h-12 pt-4 px-4 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium outline-none transition-all focus:border-[#5B5FEF] focus:ring-4 focus:ring-[#5B5FEF]/10 dark:text-white"
                  />
                  <label className="absolute left-4 top-3.5 text-xs text-slate-400 dark:text-slate-500 transition-all pointer-events-none origin-left peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-focus:top-1 peer-focus:text-xs peer-focus:text-[#5B5FEF] peer-[:not(:placeholder-shown)]:top-1 peer-[:not(:placeholder-shown)]:text-xs flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" />
                    Student Name *
                  </label>
                </div>

                {/* Register Number */}
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={registerNumber}
                    onChange={(e) => setRegisterNumber(e.target.value)}
                    placeholder=" "
                    className="peer w-full h-12 pt-4 px-4 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium outline-none transition-all focus:border-[#5B5FEF] focus:ring-4 focus:ring-[#5B5FEF]/10 dark:text-white"
                  />
                  <label className="absolute left-4 top-3.5 text-xs text-slate-400 dark:text-slate-500 transition-all pointer-events-none origin-left peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-focus:top-1 peer-focus:text-xs peer-focus:text-[#5B5FEF] peer-[:not(:placeholder-shown)]:top-1 peer-[:not(:placeholder-shown)]:text-xs flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5" />
                    Register Number *
                  </label>
                </div>
              </>
            )}

            {/* Email */}
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder=" "
                className="peer w-full h-12 pt-4 px-4 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium outline-none transition-all focus:border-[#5B5FEF] focus:ring-4 focus:ring-[#5B5FEF]/10 dark:text-white"
              />
              <label className="absolute left-4 top-3.5 text-xs text-slate-400 dark:text-slate-500 transition-all pointer-events-none origin-left peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-focus:top-1 peer-focus:text-xs peer-focus:text-[#5B5FEF] peer-[:not(:placeholder-shown)]:top-1 peer-[:not(:placeholder-shown)]:text-xs flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                Email *
              </label>
            </div>

            {/* Password */}
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder=" "
                className="peer w-full h-12 pt-4 px-4 pr-10 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium outline-none transition-all focus:border-[#5B5FEF] focus:ring-4 focus:ring-[#5B5FEF]/10 dark:text-white"
              />
              <label className="absolute left-4 top-3.5 text-xs text-slate-400 dark:text-slate-500 transition-all pointer-events-none origin-left peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-focus:top-1 peer-focus:text-xs peer-focus:text-[#5B5FEF] peer-[:not(:placeholder-shown)]:top-1 peer-[:not(:placeholder-shown)]:text-xs flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                Password *
              </label>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-350 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* Confirm Password (only for Sign up) */}
            {!isLogin && (
              <div className="relative">
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder=" "
                  className="peer w-full h-12 pt-4 px-4 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-xl text-sm font-medium outline-none transition-all focus:border-[#5B5FEF] focus:ring-4 focus:ring-[#5B5FEF]/10 dark:text-white"
                />
                <label className="absolute left-4 top-3.5 text-xs text-slate-400 dark:text-slate-500 transition-all pointer-events-none origin-left peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-sm peer-focus:top-1 peer-focus:text-xs peer-focus:text-[#5B5FEF] peer-[:not(:placeholder-shown)]:top-1 peer-[:not(:placeholder-shown)]:text-xs flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  Confirm Password *
                </label>
              </div>
            )}

            {/* Options Row (only for Login) */}
            {isLogin && (
              <div className="flex items-center justify-between text-xs font-semibold px-1">
                <label className="flex items-center gap-2 text-slate-600 dark:text-slate-450 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-200 dark:border-slate-800 text-[#5B5FEF] focus:ring-[#5B5FEF]"
                  />
                  Remember Me
                </label>
                <a
                  href="#forgot"
                  onClick={handleForgotPassword}
                  className="text-[#5B5FEF] hover:underline"
                >
                  Forgot Password?
                </a>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#5B5FEF] via-[#8B5CF6] to-[#EC4899] hover:opacity-95 shadow-md shadow-indigo-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5 hover:shadow-lg"
            >
              {isLoading ? (
                <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              ) : (
                <>
                  <Sparkles className="w-4.5 h-4.5" />
                  {isLogin ? 'Login to Studio' : 'Create Profile'}
                </>
              )}
            </button>
          </form>

          {/* Toggle Login/Sign Up */}
          <div className="text-center mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
              {isLogin ? "Don't have a profile yet? " : "Already have a profile? "}
            </span>
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setError(null);
              }}
              className="text-xs text-[#5B5FEF] font-bold hover:underline cursor-pointer bg-transparent border-none outline-none"
            >
              {isLogin ? 'Create Account' : 'Login'}
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
