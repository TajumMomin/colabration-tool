import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, Check, Share2, Mail } from 'lucide-react';

export default function InviteModal({ isOpen, onClose, roomId, roomName }) {
  const [copiedId, setCopiedId] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (!isOpen) return null;

  const joinUrl = `${window.location.origin}/workspace/${roomId}`;

  const copyToClipboard = async (text, setter) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(() => setter(false), 2000);
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-dark-950/80 backdrop-blur-sm"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ type: 'spring', duration: 0.5 }}
          className="relative w-full max-w-md overflow-hidden rounded-2xl glass-card p-6 shadow-2xl z-10"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-200/10 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Share2 className="h-5 w-5 text-indigo-400 animate-pulse" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 font-sans">
                Invite Collaborators
              </h3>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 active:scale-95 transition-all"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body Info */}
          <div className="py-6 space-y-5">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Share access to <span className="font-semibold text-indigo-500">"{roomName}"</span>. Anyone with the code or link can join and edit in real-time.
            </p>

            {/* Room ID Container */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wider uppercase">
                Room Invitation Code
              </label>
              <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800 rounded-xl px-4 py-3">
                <span className="font-mono font-bold text-lg text-slate-800 dark:text-indigo-400 tracking-widest flex-grow">
                  {roomId}
                </span>
                <button
                  onClick={() => copyToClipboard(roomId, setCopiedId)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/10 hover:bg-indigo-600 text-indigo-600 dark:text-indigo-400 dark:hover:text-white text-xs font-semibold active:scale-95 transition-all duration-200"
                >
                  {copiedId ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Code
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Room Join Link Container */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wider uppercase">
                Direct Link
              </label>
              <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800 rounded-xl px-4 py-3">
                <span className="text-xs text-slate-500 dark:text-slate-400 truncate flex-grow select-all font-mono">
                  {joinUrl}
                </span>
                <button
                  onClick={() => copyToClipboard(joinUrl, setCopiedUrl)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pink-600/10 hover:bg-pink-600 text-pink-600 dark:text-pink-400 dark:hover:text-white text-xs font-semibold active:scale-95 transition-all duration-200"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Link
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Footer Quick Action */}
          <div className="pt-4 border-t border-slate-200/10 dark:border-slate-800 flex items-center justify-end">
            <a
              href={`mailto:?subject=Join my collaboration room on CoSync&body=Hey! Come edit ${roomName} with me in real-time. Click this link to join: ${joinUrl}`}
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
            >
              <Mail className="h-4 w-4" />
              Invite via Email
            </a>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
