import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, Layers, ArrowRight, CheckCircle2, MessageSquare, Zap, MonitorPlay } from 'lucide-react';
import Navbar from '../components/Navbar';

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col bg-dark-950 text-slate-100 selection:bg-indigo-500 overflow-x-hidden">
      <Navbar />

      {/* Hero section */}
      <section className="relative flex-grow flex items-center justify-center py-20 px-4 sm:px-6 lg:px-8">
        
        {/* Glow Spheres */}
        <div className="absolute top-1/4 left-1/4 h-[350px] w-[350px] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none -z-10"></div>
        <div className="absolute bottom-1/4 right-1/4 h-[350px] w-[350px] bg-pink-500/10 rounded-full blur-[120px] pointer-events-none -z-10"></div>

        <div className="max-w-5xl mx-auto text-center space-y-8">
          
          {/* Neon Ribbon */}
          <motion.div
            initial={{ opacity: 0, y: -15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-500/20 bg-indigo-500/5 text-xs font-semibold text-indigo-400 select-none shadow-sm"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Introducing CoSync Workspace v1.0
          </motion.div>

          {/* Main Title Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="text-4xl sm:text-6xl font-extrabold tracking-tight font-sans"
          >
            Real-Time Collaboration
            <span className="block mt-2 bg-gradient-to-r from-indigo-400 via-pink-400 to-indigo-500 bg-clip-text text-transparent">
              Elevated with Co-Creative AI
            </span>
          </motion.h1>

          {/* Tagline */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="max-w-2xl mx-auto text-base sm:text-lg text-slate-400 leading-relaxed font-sans"
          >
            A high-performance workspace combining real-time document editing, synchronized whiteboard drawing boards, and contextual AI assistants. Brainstorm, draw, write, and execute concurrently with your team.
          </motion.p>

          {/* Call to Actions */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
          >
            <Link
              to="/auth"
              className="flex items-center gap-2 px-7 py-3.5 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-xl glow-indigo hover:shadow-indigo-600/30 active:scale-95 transition-all duration-200"
            >
              Get Started for Free
              <ArrowRight className="h-4.5 w-4.5" />
            </Link>

            <a
              href="#features"
              className="flex items-center gap-1.5 px-6 py-3.5 rounded-xl text-sm font-semibold border border-slate-800 bg-dark-900/50 hover:bg-dark-900 text-slate-300 hover:text-white transition-all active:scale-95"
            >
              <MonitorPlay className="h-4 w-4 text-indigo-400" />
              Explore Features
            </a>
          </motion.div>
        </div>
      </section>

      {/* App Mockup Preview */}
      <section className="relative px-4 sm:px-6 lg:px-8 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.55 }}
          className="max-w-6xl mx-auto rounded-2xl border border-slate-200/10 dark:border-slate-800 bg-slate-900/50 p-2.5 shadow-2xl backdrop-blur-sm"
        >
          <div className="rounded-xl overflow-hidden border border-slate-200/10 bg-slate-950">
            {/* Visual Header Mockup */}
            <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-200/5 select-none">
              <div className="flex items-center gap-1.5">
                <div className="h-3 w-3 rounded-full bg-rose-500/80"></div>
                <div className="h-3 w-3 rounded-full bg-amber-500/80"></div>
                <div className="h-3 w-3 rounded-full bg-emerald-500/80"></div>
              </div>
              <span className="text-[10px] font-mono text-slate-500">https://cosync.io/workspace/R412-A</span>
              <div className="w-9"></div>
            </div>
            
            {/* Main Mockup grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 h-[250px] md:h-[350px]">
              <div className="bg-slate-900/80 rounded-lg border border-slate-200/5 p-4 flex flex-col justify-between">
                <div>
                  <div className="h-4 w-28 bg-indigo-500/20 rounded mb-2.5 animate-pulse"></div>
                  <div className="h-3 w-full bg-slate-800 rounded mb-2"></div>
                  <div className="h-3 w-5/6 bg-slate-800 rounded mb-2"></div>
                  <div className="h-3 w-4/6 bg-slate-800 rounded"></div>
                </div>
                <div className="h-6 w-full bg-slate-950/50 rounded border border-slate-200/5 flex items-center justify-between px-2 text-[9px] text-slate-500 font-mono">
                  <span>Synced</span>
                  <span>143 words</span>
                </div>
              </div>
              
              <div className="bg-slate-900/80 rounded-lg border border-slate-200/5 p-4 flex flex-col justify-between items-center relative overflow-hidden">
                <div className="absolute inset-0 bg-dark-950/20 flex flex-col items-center justify-center">
                  <div className="h-20 w-20 rounded-full border-2 border-dashed border-indigo-500/30 flex items-center justify-center animate-spin text-slate-700 text-xs">
                    Canvas
                  </div>
                </div>
                <span className="text-[9px] text-slate-500 font-mono self-start z-15">Whiteboard Sync Grid</span>
              </div>

              <div className="bg-slate-900/80 rounded-lg border border-slate-200/5 p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                    <div className="h-3 w-16 bg-slate-800 rounded"></div>
                  </div>
                  <div className="h-2.5 w-full bg-slate-850 rounded mb-1.5"></div>
                  <div className="h-2.5 w-11/12 bg-slate-850 rounded mb-1.5"></div>
                  <div className="h-2.5 w-10/12 bg-indigo-950/60 border border-indigo-500/10 rounded mb-1.5"></div>
                </div>
                <div className="h-7 w-full bg-indigo-600 rounded flex items-center justify-center text-[10px] font-bold text-white shadow">
                  Consulting Copilot...
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Features Showcase */}
      <section id="features" className="py-24 border-t border-slate-900 bg-dark-950/50 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight font-sans">
              Engineered for Co-Creative Acceleration
            </h2>
            <p className="text-sm sm:text-base text-slate-400">
              CoSync integrates four vital team collaboration layers into a highly responsive, consolidated environment.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
            
            {/* Feature 1 */}
            <div className="rounded-xl border border-slate-800 bg-dark-900/40 p-6 space-y-4 hover:border-slate-700/50 hover:bg-dark-900/80 transition-all group">
              <div className="h-10 w-10 rounded-lg bg-indigo-500/10 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                <Zap className="h-5 w-5 text-indigo-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-200">Real-Time Sync Engine</h3>
              <p className="text-xs text-slate-400 leading-relaxed leading-5">
                WebSocket pipeline broadcasts character additions, caret selections, and paint brushes. Collaborator avatars follow keystrokes without performance jitter.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="rounded-xl border border-slate-800 bg-dark-900/40 p-6 space-y-4 hover:border-slate-700/50 hover:bg-dark-900/80 transition-all group">
              <div className="h-10 w-10 rounded-lg bg-pink-500/10 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                <Layers className="h-5 w-5 text-pink-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-200">Shared Visual Whiteboard</h3>
              <p className="text-xs text-slate-400 leading-relaxed leading-5">
                A highly scaling vector canvas allows multiple users to paint simultaneously. Features pen sizes, highlighters, eraser systems, and clear commands.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="rounded-xl border border-slate-800 bg-dark-900/40 p-6 space-y-4 hover:border-slate-700/50 hover:bg-dark-900/80 transition-all group">
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                <MessageSquare className="h-5 w-5 text-emerald-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-200">AI Chat Assistant</h3>
              <p className="text-xs text-slate-400 leading-relaxed leading-5">
                Side-panel assistant ingests documents dynamically to summarize, create actions, polish notes, or answer queries. Supports voice inputs and speech synthesis.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-10 bg-dark-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-500 font-medium">
          <p>© {new Date().getFullYear()} CoSync.io • Developed as a Modern Full-Stack AI Real-Time Suite.</p>
        </div>
      </footer>
    </div>
  );
}
