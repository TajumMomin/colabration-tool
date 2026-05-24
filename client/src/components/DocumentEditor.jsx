import React, { useState, useEffect, useRef } from 'react';
import { FileText, Eye, Edit3, Clipboard, Check, Sparkles } from 'lucide-react';
import LiveCursors from './LiveCursors';

export default function DocumentEditor({ roomId, text, onTextChange, cursors, socket, typingStatus }) {
  const [copied, setCopied] = useState(false);
  const [editorMode, setEditorMode] = useState('edit'); // 'edit' | 'preview'
  const textareaRef = useRef(null);
  const localUpdateRef = useRef(false);

  // Preserve caret position during remote sync operations
  useEffect(() => {
    if (textareaRef.current && !localUpdateRef.current) {
      const textarea = textareaRef.current;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      
      // Update text in DOM element directly to prevent layout glitches
      textarea.value = text;
      
      // Restore cursor locations safely
      textarea.setSelectionRange(start, end);
    }
    localUpdateRef.current = false;
  }, [text]);

  // Handle typing inputs
  const handleChange = (e) => {
    const newText = e.target.value;
    localUpdateRef.current = true;
    
    // Relay changes to container controller
    onTextChange(newText);

    // Emit character sync to Socket IO pipeline
    if (socket) {
      socket.emit('doc-change', { roomId, text: newText });
    }
  };

  // Track Cursor Position Percentages
  const handleMouseMove = (e) => {
    if (!socket || !textareaRef.current) return;
    const rect = textareaRef.current.getBoundingClientRect();
    
    // Calculate cursor location percentages relative to text element
    const xPercent = (e.clientX - rect.left) / rect.width;
    const yPercent = (e.clientY - rect.top) / rect.height;

    socket.emit('cursor-move', {
      roomId,
      cursor: {
        xPercent: Math.max(0, Math.min(1, xPercent)),
        yPercent: Math.max(0, Math.min(1, yPercent)),
        area: 'document'
      }
    });
  };

  // Keyboard typing state relays (Typing Indicators)
  const typingTimeoutRef = useRef(null);
  const handleKeyDown = () => {
    if (!socket) return;
    
    socket.emit('typing-state', { roomId, isTyping: true });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing-state', { roomId, isTyping: false });
    }, 2000);
  };

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error(err);
    }
  };

  // Simple dynamic markdown preview builder
  const renderPreview = () => {
    if (!text.trim()) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-500 py-20 font-sans italic text-sm">
          No document content to preview. Start writing in "Edit Mode"!
        </div>
      );
    }

    // Dynamic simple Markdown replacement
    const formatted = text
      .replace(/^### (.*$)/gim, '<h3 class="text-lg font-bold text-indigo-500 dark:text-indigo-400 mt-4 mb-2 font-sans">$1</h3>')
      .replace(/^## (.*$)/gim, '<h2 class="text-xl font-extrabold text-slate-800 dark:text-slate-100 mt-6 mb-3 font-sans border-b border-slate-200/20 pb-1">$1</h2>')
      .replace(/^# (.*$)/gim, '<h1 class="text-2xl font-black text-slate-900 dark:text-white mt-8 mb-4 font-sans">$1</h1>')
      .replace(/^\- \`\[ \]\` (.*$)/gim, '<div class="flex items-center gap-2 my-1"><input type="checkbox" disabled class="rounded border-slate-700 bg-slate-800 text-indigo-600" /> <span class="text-sm">$1</span></div>')
      .replace(/^\- \`\[x\]\` (.*$)/gim, '<div class="flex items-center gap-2 my-1"><input type="checkbox" checked disabled class="rounded border-slate-700 bg-slate-800 text-indigo-600" /> <span class="text-sm line-through text-slate-500">$1</span></div>')
      .replace(/^\- (.*$)/gim, '<li class="ml-4 list-disc text-sm text-slate-700 dark:text-slate-300 my-1">$1</li>')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-slate-900 dark:text-white">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="italic text-slate-800 dark:text-slate-200">$1</em>')
      .replace(/`([^`]+)`/g, '<code class="bg-slate-200 dark:bg-slate-800/80 px-1.5 py-0.5 rounded text-xs font-mono text-indigo-600 dark:text-indigo-300">$1</code>')
      .split('\n')
      .map(line => {
        if (line.trim().startsWith('<h') || line.trim().startsWith('<li') || line.trim().startsWith('<div')) {
          return line;
        }
        return line ? `<p class="text-sm leading-relaxed text-slate-700 dark:text-slate-300 mb-2 font-sans">${line}</p>` : '<br/>';
      })
      .join('');

    return (
      <div 
        className="prose prose-invert max-w-none p-6 overflow-y-auto h-full"
        dangerouslySetInnerHTML={{ __html: formatted }}
      />
    );
  };

  const getWordCount = () => text.trim() ? text.trim().split(/\s+/).length : 0;
  const getCharCount = () => text.length;

  return (
    <div className="flex flex-col h-full rounded-2xl border border-slate-200/50 dark:border-slate-800 bg-white dark:bg-dark-900/40 backdrop-blur-sm shadow-xl overflow-hidden group">
      {/* Editor Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-dark-950/40 border-b border-slate-200/50 dark:border-slate-800/50 transition-colors">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-indigo-600/10 flex items-center justify-center">
            <FileText className="h-4.5 w-4.5 text-indigo-500" />
          </div>
          <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Workspace Document
          </span>
        </div>

        {/* Action controls */}
        <div className="flex items-center gap-2.5">
          {/* Editor Mode Swappers */}
          <div className="flex items-center bg-slate-200/60 dark:bg-slate-800/60 rounded-lg p-0.5 border border-slate-200/10">
            <button
              onClick={() => setEditorMode('edit')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold active:scale-95 transition-all ${
                editorMode === 'edit'
                  ? 'bg-white dark:bg-dark-900 text-indigo-600 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Edit3 className="h-3 w-3" />
              Editor
            </button>
            <button
              onClick={() => setEditorMode('preview')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold active:scale-95 transition-all ${
                editorMode === 'preview'
                  ? 'bg-white dark:bg-dark-900 text-indigo-600 dark:text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Eye className="h-3 w-3" />
              Preview
            </button>
          </div>

          <button
            onClick={copyText}
            className="p-1.5 rounded-lg border border-slate-200/50 dark:border-slate-800 bg-white dark:bg-dark-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 active:scale-95 transition-all"
            title="Copy entire document"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-500" />
            ) : (
              <Clipboard className="h-4 w-4 text-slate-400 hover:text-slate-200" />
            )}
          </button>
        </div>
      </div>

      {/* Editor Content Area */}
      <div className="relative flex-grow min-h-[300px] h-[450px]">
        {editorMode === 'edit' ? (
          <>
            {/* Live user cursors overlay */}
            <LiveCursors cursors={cursors} areaId="document" />

            <textarea
              ref={textareaRef}
              onChange={handleChange}
              onMouseMove={handleMouseMove}
              onKeyDown={handleKeyDown}
              placeholder="Start drafting meeting transcripts, technical outlines, or notes with your team here. Supports simple Markdown previewing (e.g. # Header, - list, **bold**)..."
              className="w-full h-full p-6 bg-transparent dark:text-slate-200 text-slate-800 placeholder-slate-400 dark:placeholder-slate-500 doc-textarea overflow-y-auto focus:ring-0 resize-none border-none border-transparent text-sm selection:bg-indigo-600/30 font-sans"
            />
          </>
        ) : (
          <div className="w-full h-full overflow-y-auto bg-slate-50/20 dark:bg-dark-950/10">
            {renderPreview()}
          </div>
        )}
      </div>

      {/* Stats and indicators footer */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-slate-200/50 dark:border-slate-800 bg-slate-50/50 dark:bg-dark-950/20 text-xs text-slate-500 font-medium">
        {/* Active typing toasts */}
        <div className="flex items-center gap-1.5">
          {typingStatus ? (
            <span className="flex items-center gap-1.5 text-indigo-500 font-semibold animate-pulse">
              <Sparkles className="h-3 w-3" />
              {typingStatus}
            </span>
          ) : (
            <span>Ready to edit</span>
          )}
        </div>

        {/* Word Counts */}
        <div className="flex items-center gap-3">
          <span>{getWordCount()} words</span>
          <span className="h-3 w-px bg-slate-300 dark:bg-slate-700"></span>
          <span>{getCharCount()} chars</span>
        </div>
      </div>
    </div>
  );
}
