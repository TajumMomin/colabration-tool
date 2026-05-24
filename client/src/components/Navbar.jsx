import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Sun, Moon, LogOut, Layers, Sparkles, Home, FolderKanban } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-slate-200/10 dark:border-slate-800/50 bg-white/70 dark:bg-dark-950/70 backdrop-blur-md transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-pink-500 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-300">
              <Layers className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 dark:from-white dark:via-slate-200 dark:to-slate-400 bg-clip-text text-transparent group-hover:opacity-90 transition-opacity">
              CoSync<span className="text-indigo-500 font-medium">.io</span>
            </span>
          </Link>

          {/* Navigation Controls */}
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400 transition-colors"
                >
                  <FolderKanban className="h-4 w-4" />
                  Dashboard
                </Link>
                <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block"></div>
                
                {/* User Badge */}
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center text-xs font-semibold text-white shadow-md">
                    {user.username.substring(0, 2).toUpperCase()}
                  </div>
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-200 hidden md:block">
                    {user.username}
                  </span>
                </div>
              </>
            ) : (
              <Link
                to="/auth"
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white shadow-md hover:shadow-indigo-500/20 active:scale-95 transition-all duration-200"
              >
                <Sparkles className="h-4 w-4" />
                Sign In
              </Link>
            )}

            {/* Global Actions */}
            <div className="flex items-center gap-2 border-l border-slate-200/20 dark:border-slate-800 pl-4">
              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 active:scale-95 transition-all duration-200"
                aria-label="Toggle Theme Mode"
              >
                {theme === 'dark' ? (
                  <Sun className="h-5 w-5 text-indigo-400 hover:text-indigo-300" />
                ) : (
                  <Moon className="h-5 w-5 text-slate-600 hover:text-slate-900" />
                )}
              </button>

              {/* Logout Button */}
              {user && (
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg text-rose-500 hover:bg-rose-50/10 dark:hover:bg-rose-500/10 active:scale-95 transition-all duration-200"
                  title="Logout Session"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
