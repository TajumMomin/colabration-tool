import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import { Lock, Mail, User, ShieldAlert, Sparkles, Loader2, ArrowRight } from 'lucide-react';

export default function Auth() {
  const { login, signup, user } = useAuth();
  const navigate = useNavigate();
  
  const [isLoginTab, setIsLoginTab] = useState(true);
  const [formData, setFormData] = useState({ username: '', email: '', password: '' });
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // If already logged in, push to Dashboard
  React.useEffect(() => {
    if (user) navigate('/dashboard');
  }, [user, navigate]);

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { username, email, password } = formData;

    if (!email || !password || (!isLoginTab && !username)) {
      setErrorMsg('Please populate all required fields.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      if (isLoginTab) {
        await login(email, password);
      } else {
        await signup(username, email, password);
      }
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Authentication operation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-dark-950 text-slate-100 relative">
      <Navbar />

      {/* Glow Ambient Spheres */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[400px] w-[450px] bg-indigo-600/10 rounded-full blur-[140px] pointer-events-none -z-10"></div>

      <div className="flex-grow flex items-center justify-center py-16 px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md rounded-2xl glass-card p-8 shadow-2xl relative border border-slate-200/10"
        >
          {/* Header */}
          <div className="text-center space-y-2.5 pb-6">
            <div className="mx-auto h-11 w-11 rounded-xl bg-gradient-to-tr from-indigo-500 to-pink-500 flex items-center justify-center shadow-lg animate-pulse">
              <Lock className="h-5.5 w-5.5 text-white" />
            </div>
            <h2 className="text-2xl font-black tracking-tight font-sans text-white">
              {isLoginTab ? 'Sign in to CoSync' : 'Create workspace account'}
            </h2>
            <p className="text-xs text-slate-400">
              Access real-time visual whiteboards & co-writing AI tools
            </p>
          </div>

          {/* Toggle Tabs */}
          <div className="flex bg-slate-200/40 dark:bg-slate-900/60 p-1 rounded-xl mb-6 border border-slate-200/5">
            <button
              onClick={() => {
                setIsLoginTab(true);
                setErrorMsg('');
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-bold active:scale-98 transition-all ${
                isLoginTab
                  ? 'bg-white dark:bg-dark-950 text-indigo-500 dark:text-white shadow-md'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => {
                setIsLoginTab(false);
                setErrorMsg('');
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-bold active:scale-98 transition-all ${
                !isLoginTab
                  ? 'bg-white dark:bg-dark-950 text-indigo-500 dark:text-white shadow-md'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Sign Up
            </button>
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-500 text-xs font-medium mb-5">
              <ShieldAlert className="h-4.5 w-4.5 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Auth Form */}
          <form onSubmit={handleSubmit} className="space-y-4 font-sans">
            {/* Username block */}
            {!isLoginTab && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 tracking-wider">
                  Full name / Handle
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-3 text-slate-500">
                    <User className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    placeholder="Enter your screen name"
                    required
                    className="w-full bg-slate-100 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-800 dark:text-slate-150 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Email block */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400 tracking-wider">
                Email address
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-slate-500">
                  <Mail className="h-4 w-4" />
                </span>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter email address"
                  required
                  className="w-full bg-slate-100 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-800 dark:text-slate-150 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-colors"
                />
              </div>
            </div>

            {/* Password block */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400 tracking-wider">
                Password
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-slate-500">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  className="w-full bg-slate-100 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-800 dark:text-slate-150 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-colors"
                />
              </div>
            </div>

            {/* Submit CTA */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg glow-indigo hover:shadow-indigo-600/35 transition-all duration-200 active:scale-98"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                  Authenticating...
                </>
              ) : (
                <>
                  {isLoginTab ? 'Sign In' : 'Create Account'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
