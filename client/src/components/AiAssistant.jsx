import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, Mic, MicOff, Volume2, ArrowRight, CornerDownLeft, Loader2, PlayCircle, Plus } from 'lucide-react';
import { API_BASE_URL } from '../context/AuthContext';

const PRESETS = [
  { label: '📝 Summarize Notes', query: 'Please summarize our current notes and outline the core details.' },
  { label: '🎯 Extract Actions', query: 'Extract clean action items and Todo tasks from our active document.' },
  { label: '✨ Professional Polish', query: 'Polish the writing inside our document. Correct grammar and make it read professionally.' },
  { label: '💡 Brainstorm Ideas', query: 'Help us brainstorm three new innovative expansion strategies based on this document.' }
];

export default function AiAssistant({ token, documentContent, onInjectText }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `### 🤖 Welcome to CoSync-AI!
I am synchronized with your active document and drawing canvas. Here is how I can assist your team:

- **Document Ingestion**: Type questions or select one of the quick templates below. I will automatically ingest and read your current editor content.
- **Copywriting Presets**: Summarize pages, fix spelling errors, or draft formal outlines.
- **Voice Capabilities**: Click the microphone icon to dictate ideas.
- **Direct Injection**: Click the **Inject to Editor** button on any of my drafts to apply it to your workspace instantly!`
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState(null);
  
  const chatEndRef = useRef(null);
  const recognitionRef = useRef(null);

  // Auto Scroll Chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Set up Speech Recognition (Web Speech API)
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onresult = (e) => {
        const transcript = e.results[0][0].transcript;
        setInput(prev => (prev ? `${prev} ${transcript}` : transcript));
      };

      rec.onend = () => {
        setIsRecording(false);
      };

      rec.onerror = (e) => {
        console.error('Speech recognition error:', e.error);
        setIsRecording(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  const toggleRecording = () => {
    if (!recognitionRef.current) {
      alert('Voice dictation is not supported by your current browser. Try using Google Chrome or Microsoft Edge.');
      return;
    }

    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      setIsRecording(true);
      recognitionRef.current.start();
    }
  };

  const handleSend = async (customQuery = null) => {
    const prompt = customQuery || input;
    if (!prompt.trim() || isLoading) return;

    // Save User Query
    const userMsg = { role: 'user', content: prompt };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          prompt,
          documentContent
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      setMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'assistant', content: `⚠️ **AI Service Error**: Could not complete query. Detail: ${err.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Text to Speech Synth
  const speakText = (text, index) => {
    if ('speechSynthesis' in window) {
      // If currently speaking, toggle off
      if (speakingIndex === index) {
        window.speechSynthesis.cancel();
        setSpeakingIndex(null);
        return;
      }

      window.speechSynthesis.cancel();
      // Remove Markdown punctuation from audio voice reading for clean synth output
      const cleanText = text
        .replace(/[\#\*\_\[\]\-\(\)\`]/g, '')
        .replace(/inject to editor/gi, '');

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.onend = () => setSpeakingIndex(null);
      utterance.onerror = () => setSpeakingIndex(null);

      setSpeakingIndex(index);
      window.speechSynthesis.speak(utterance);
    } else {
      alert('Text-to-speech audio is not supported in this browser.');
    }
  };

  // Static Markdown Parser for chatbot response bubbles
  const renderMessageContent = (content) => {
    const formatted = content
      .replace(/^### (.*$)/gim, '<h3 class="text-sm font-bold text-indigo-400 mt-3 mb-1.5 font-sans">$1</h3>')
      .replace(/^## (.*$)/gim, '<h2 class="text-base font-extrabold text-slate-200 mt-4 mb-2 font-sans border-b border-slate-700/50 pb-0.5">$1</h2>')
      .replace(/^# (.*$)/gim, '<h1 class="text-lg font-black text-white mt-5 mb-3 font-sans">$1</h1>')
      .replace(/^\- \`\[ \]\` (.*$)/gim, '<div class="flex items-center gap-1.5 my-1"><input type="checkbox" disabled class="rounded border-slate-700 bg-slate-800 text-indigo-600 scale-90" /> <span class="text-xs text-slate-300">$1</span></div>')
      .replace(/^\- \`\[x\]\` (.*$)/gim, '<div class="flex items-center gap-1.5 my-1"><input type="checkbox" checked disabled class="rounded border-slate-700 bg-slate-800 text-indigo-600 scale-90" /> <span class="text-xs text-slate-500 line-through">$1</span></div>')
      .replace(/^\- (.*$)/gim, '<li class="ml-3.5 list-disc text-xs text-slate-300 my-0.5">$1</li>')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-white">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="italic text-slate-300">$1</em>')
      .replace(/`([^`]+)`/g, '<code class="bg-slate-800 px-1 py-0.5 rounded text-[10px] font-mono text-indigo-300">$1</code>')
      .split('\n')
      .map(line => {
        if (line.trim().startsWith('<h') || line.trim().startsWith('<li') || line.trim().startsWith('<div')) {
          return line;
        }
        return line ? `<p class="text-xs leading-relaxed text-slate-300 mb-1.5 font-sans">${line}</p>` : '<br/>';
      })
      .join('');

    return (
      <div 
        className="prose prose-invert max-w-none text-xs break-words"
        dangerouslySetInnerHTML={{ __html: formatted }}
      />
    );
  };

  return (
    <div className="flex flex-col h-full rounded-2xl border border-slate-200/50 dark:border-slate-800 bg-white dark:bg-dark-900/40 backdrop-blur-sm shadow-xl overflow-hidden">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-dark-950/40 border-b border-slate-200/50 dark:border-slate-800/50">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-pink-500 flex items-center justify-center glow-indigo">
            <Sparkles className="h-4.5 w-4.5 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              CoSync Copilot
            </h3>
            <p className="text-[10px] text-emerald-500 font-medium tracking-wide">
              ONLINE • CONTEXT LOADED
            </p>
          </div>
        </div>
      </div>

      {/* Chat Messages Log */}
      <div className="flex-grow p-4 overflow-y-auto space-y-4 max-h-[350px] md:max-h-none h-[400px]">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`flex flex-col ${
              msg.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            {/* Sender Label */}
            <span className="text-[10px] font-bold text-slate-400 mb-1">
              {msg.role === 'user' ? 'YOU' : 'COSYNC-AI'}
            </span>

            {/* Bubble */}
            <div
              className={`max-w-[90%] rounded-xl px-4 py-3 shadow-md ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white rounded-tr-none'
                  : 'bg-slate-100 dark:bg-slate-950/50 border border-slate-200/30 dark:border-slate-800/60 text-slate-200 rounded-tl-none'
              }`}
            >
              {msg.role === 'user' ? (
                <p className="text-xs leading-relaxed font-sans">{msg.content}</p>
              ) : (
                <>
                  {renderMessageContent(msg.content)}

                  {/* Actions Bar inside AI bubbles */}
                  <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-slate-200/10 dark:border-slate-800/40">
                    {/* Read Out loud */}
                    <button
                      onClick={() => speakText(msg.content, index)}
                      className={`flex items-center gap-1 text-[10px] font-semibold transition-colors ${
                        speakingIndex === index
                          ? 'text-pink-500 animate-pulse'
                          : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      {speakingIndex === index ? 'Mute' : 'Listen'}
                    </button>

                    <div className="h-3 w-px bg-slate-300 dark:bg-slate-800" />

                    {/* Inject to Editor */}
                    <button
                      onClick={() => {
                        // Extracting text without titles
                        const cleanOutput = msg.content
                          .replace(/^### (.*$)/gim, '')
                          .replace(/^## (.*$)/gim, '')
                          .replace(/^# (.*$)/gim, '');
                        onInjectText(cleanOutput);
                      }}
                      className="flex items-center gap-1 text-[10px] font-bold text-indigo-500 hover:text-indigo-400 hover:underline transition-colors"
                    >
                      <CornerDownLeft className="h-3.5 w-3.5" />
                      Inject to Editor
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        ))}

        {/* Loading Bubble */}
        {isLoading && (
          <div className="flex flex-col items-start">
            <span className="text-[10px] font-bold text-slate-400 mb-1">COSYNC-AI</span>
            <div className="rounded-xl px-4 py-3 bg-slate-100 dark:bg-slate-950/50 border border-slate-200/30 dark:border-slate-800/60 rounded-tl-none flex items-center gap-2 text-slate-400">
              <Loader2 className="h-4.5 w-4.5 animate-spin text-indigo-500" />
              <span className="text-xs animate-pulse">Consulting notes and drafting output...</span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Quick Templates Panel */}
      <div className="px-4 py-2 border-t border-slate-200/25 dark:border-slate-800/40 bg-slate-50/50 dark:bg-dark-950/10 space-y-1.5">
        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">
          Quick AI Templates
        </span>
        <div className="flex flex-wrap gap-1.5 pb-1">
          {PRESETS.map((preset, i) => (
            <button
              key={i}
              onClick={() => handleSend(preset.query)}
              className="px-2.5 py-1 text-[10px] font-semibold rounded-md border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 bg-white hover:bg-slate-50 dark:bg-dark-900 dark:hover:bg-slate-800 text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-white transition-all duration-200 active:scale-95"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Input controls form */}
      <div className="p-4 border-t border-slate-200/50 dark:border-slate-800 bg-slate-50 dark:bg-dark-950/30">
        <div className="flex items-center gap-2">
          {/* Microphone dictate trigger */}
          <button
            onClick={toggleRecording}
            className={`p-2.5 rounded-xl border border-slate-200/50 dark:border-slate-800/80 bg-white dark:bg-dark-900 active:scale-95 transition-all duration-200 ${
              isRecording
                ? 'border-indigo-500 text-pink-500 bg-indigo-500/10'
                : 'text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
            title="Dictate message (Speech to Text)"
          >
            {isRecording ? (
              <div className="flex items-center gap-1">
                <span className="bar"></span>
                <span className="bar"></span>
                <span className="bar"></span>
              </div>
            ) : (
              <Mic className="h-4.5 w-4.5" />
            )}
          </button>

          {/* Typing input */}
          <div className="relative flex-grow">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={isRecording ? "Listening..." : "Ask AI co-writer..."}
              disabled={isRecording}
              className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-slate-200/50 dark:border-slate-800 bg-white dark:bg-dark-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 text-xs font-sans focus:outline-none focus:border-indigo-500 transition-colors"
            />
            <button
              onClick={() => handleSend()}
              className="absolute right-2 top-2 p-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white active:scale-95 transition-all"
            >
              <Send className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
