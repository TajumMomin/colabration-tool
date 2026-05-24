import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import io from 'socket.io-client';
import { useAuth, API_BASE_URL } from '../context/AuthContext';

import Navbar from '../components/Navbar';
import DocumentEditor from '../components/DocumentEditor';
import Whiteboard from '../components/Whiteboard';
import AiAssistant from '../components/AiAssistant';
import InviteModal from '../components/InviteModal';

import { 
  Users, Share2, FileText, Palette, Sparkles, 
  ArrowLeft, Download, ShieldAlert, CheckCircle2, 
  Wifi, WifiOff, CloudLightning 
} from 'lucide-react';

export default function Workspace() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();

  // Workspace Info State
  const [roomName, setRoomName] = useState('Loading workspace...');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeUsers, setActiveUsers] = useState([]);
  const [syncState, setSyncState] = useState('syncing'); // 'syncing' | 'synced' | 'disconnected'

  // Sycned Components States
  const [documentText, setDocumentText] = useState('');
  const [drawingHistory, setDrawingHistory] = useState([]);
  
  // Real-time tracking states
  const [cursors, setCursors] = useState({});
  const [typingStates, setTypingStates] = useState({}); // userId -> isTyping
  const [toasts, setToasts] = useState([]); // List of live joining alerts

  // UI state
  const [activeTab, setActiveTab] = useState('split'); // 'split' | 'editor' | 'whiteboard'
  const [isInviteOpen, setIsInviteOpen] = useState(false);

  const socketRef = useRef(null);

  // Protected route validator
  useEffect(() => {
    if (!user && !localStorage.getItem('collab_token')) {
      navigate('/auth');
    }
  }, [user, navigate]);

  // Fetch Room information details
  useEffect(() => {
    const fetchRoomDetails = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/rooms/${roomId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await res.json();
        if (res.ok) {
          setRoomName(data.name);
        } else {
          setErrorMsg(data.message || 'Error joining workspace.');
        }
      } catch (err) {
        console.error(err);
        setErrorMsg('API Server unreachable.');
      }
    };

    if (token) fetchRoomDetails();
  }, [roomId, token]);

  // Handle Toast Alerts
  const addToast = (text, type = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // Socket connection lifecycle
  useEffect(() => {
    if (!user || !roomId) return;

    setSyncState('syncing');

    // 1. Establish connection to Backend Socket
    const socket = io(API_BASE_URL);
    socketRef.current = socket;

    // 2. Emit join-room
    socket.emit('join-room', { roomId, user });

    // 3. Listeners
    socket.on('connect', () => {
      setSyncState('synced');
    });

    socket.on('disconnect', () => {
      setSyncState('disconnected');
    });

    // Populate room state on join
    socket.on('init-state', ({ document, drawingHistory }) => {
      setDocumentText(document || '');
      setDrawingHistory(drawingHistory || []);
      setSyncState('synced');
    });

    // Collaborator Joins
    socket.on('user-joined', ({ user: joinedUser, activeUsers: updatedUsers }) => {
      setActiveUsers(updatedUsers);
      
      // Don't alert toast for yourself
      if (joinedUser.userId !== (user.id || user._id)) {
        addToast(`${joinedUser.username} has joined the workspace!`, 'success');
      }
    });

    // Collaborator Disconnects
    socket.on('user-left', ({ username, activeUsers: updatedUsers }) => {
      setActiveUsers(updatedUsers);
      addToast(`${username} has left the workspace.`, 'warning');
      
      // Cleanup cursor position for left user
      setCursors(prev => {
        const copy = { ...prev };
        delete copy[username];
        return copy;
      });
    });

    // Text Editor sync update
    socket.on('doc-update', ({ text }) => {
      setDocumentText(text);
    });

    // Whiteboard Sync update
    socket.on('draw-update', (stroke) => {
      setDrawingHistory(prev => [...prev, stroke]);
    });

    // Whiteboard clear command
    socket.on('canvas-clear-update', () => {
      setDrawingHistory([]);
      addToast('Whiteboard was cleared.', 'warning');
    });

    // Cursor position relays
    socket.on('cursor-update', ({ userId, username, color, cursor }) => {
      setCursors(prev => ({
        ...prev,
        [userId]: { username, color, cursor }
      }));
    });

    // Typing Relays
    socket.on('typing-update', ({ userId, username, isTyping }) => {
      setTypingStates(prev => {
        const copy = { ...prev };
        if (isTyping) {
          copy[userId] = username;
        } else {
          delete copy[userId];
        }
        return copy;
      });
    });

    // Cleanup on unmount
    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [roomId, user]);

  // Inject Text into document (AI panel callback)
  const handleInjectText = (injectedText) => {
    const caretPadding = "\n\n--- AI Assistant Draft ---\n" + injectedText + "\n-------------------------\n";
    const combined = documentText + caretPadding;
    setDocumentText(combined);

    // Sync injection to sockets
    if (socketRef.current) {
      socketRef.current.emit('doc-change', { roomId, text: combined });
    }

    addToast('AI Draft appended into document!', 'success');
  };

  // Compile document words into printable high-fidelity HTML blob for direct PDF downloads
  const handleExportPDF = () => {
    try {
      const cleanMarkdownText = documentText || "Empty Workspace Document Content.";
      const formattedHTML = `
        <html>
          <head>
            <title>${roomName} - Document Export</title>
            <style>
              body { font-family: system-ui, sans-serif; line-height: 1.6; padding: 40px; color: #1e293b; }
              h1 { color: #4338ca; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; }
              h2 { color: #1e1b4b; margin-top: 24px; }
              p { margin-bottom: 16px; }
              pre { background: #f1f5f9; padding: 12px; border-radius: 6px; font-family: monospace; }
              .footer { margin-top: 40px; font-size: 11px; color: #94a3b8; border-t: 1px solid #e2e8f0; padding-top: 12px; }
            </style>
          </head>
          <body>
            <h1>${roomName}</h1>
            <p><strong>Exported Session Code:</strong> ${roomId}</p>
            <p><strong>Export Date:</strong> ${new Date().toLocaleDateString()}</p>
            <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
            <div style="white-space: pre-wrap;">${cleanMarkdownText.replace(/[\#\*\_\[\]\-\(\)\`]/g, '')}</div>
            <div class="footer">Exported from CoSync.io real-time collaboration suite.</div>
          </body>
        </html>
      `;

      const blob = new Blob([formattedHTML], { type: 'text/html' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${roomName.replace(/\s+/g, '_')}_document.html`;
      link.click();
      
      addToast('Document exported successfully!', 'success');
    } catch (err) {
      console.error(err);
      addToast('Error exporting file.', 'warning');
    }
  };

  // Compile active typing states into a single clean feedback string
  const getTypingFeedback = () => {
    const typers = Object.values(typingStates);
    if (typers.length === 0) return '';
    if (typers.length === 1) return `${typers[0]} is typing...`;
    if (typers.length === 2) return `${typers[0]} and ${typers[1]} are typing...`;
    return 'Multiple users are typing...';
  };

  if (errorMsg) {
    return (
      <div className="min-h-screen bg-dark-950 flex flex-col items-center justify-center p-6 space-y-6">
        <ShieldAlert className="h-14 w-14 text-rose-500 animate-bounce" />
        <div className="text-center space-y-2">
          <h2 className="text-lg font-bold text-white">Access Denied</h2>
          <p className="text-sm text-slate-400 max-w-sm">{errorMsg}</p>
        </div>
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-1.5 px-4.5 py-2 rounded-xl bg-slate-800 text-slate-200 hover:text-white hover:bg-slate-700 font-semibold active:scale-95 transition-all text-xs"
        >
          <ArrowLeft className="h-4 w-4" />
          Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-dark-950 text-slate-100 overflow-x-hidden selection:bg-indigo-500 select-none">
      <Navbar />

      {/* Invites modal pop up */}
      <InviteModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        roomId={roomId}
        roomName={roomName}
      />

      {/* Floating Join/Leave Toasts Overlay */}
      <div className="fixed top-20 right-4 z-50 flex flex-col gap-2 pointer-events-none select-none max-w-sm w-full">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`px-4 py-3 rounded-xl shadow-lg border text-xs font-bold font-sans flex items-center gap-2 animate-slide-in pointer-events-auto backdrop-blur-md ${
              toast.type === 'success'
                ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                : 'border-amber-500/20 bg-amber-500/10 text-amber-400'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-4.5 w-4.5 flex-shrink-0 text-emerald-400" />
            ) : (
              <CloudLightning className="h-4.5 w-4.5 flex-shrink-0 text-amber-400" />
            )}
            <span>{toast.text}</span>
          </div>
        ))}
      </div>

      {/* Primary Room Title Header controls */}
      <header className="px-4 sm:px-6 lg:px-8 py-4 bg-slate-900/40 border-b border-slate-200/5 backdrop-blur-md select-none font-sans">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          
          {/* Room Name, Code, and Connection state */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/dashboard')}
              className="p-2 rounded-lg border border-slate-800 bg-dark-900/50 text-slate-400 hover:text-white hover:bg-dark-900 transition-all active:scale-90"
              title="Return to Dashboard"
            >
              <ArrowLeft className="h-4.5 w-4.5" />
            </button>
            
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base font-extrabold text-white truncate">
                  {roomName}
                </h1>
                
                {/* Sync Mode Pulser */}
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-slate-200/5 bg-slate-950/40 text-[9px] font-bold text-slate-400 uppercase">
                  {syncState === 'synced' && (
                    <>
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 pulse-green"></span>
                      <span className="text-emerald-500 font-bold">Synced</span>
                    </>
                  )}
                  {syncState === 'syncing' && (
                    <>
                      <Wifi className="h-3 w-3 text-amber-500 animate-pulse" />
                      <span className="text-amber-500">Syncing</span>
                    </>
                  )}
                  {syncState === 'disconnected' && (
                    <>
                      <WifiOff className="h-3 w-3 text-rose-500" />
                      <span className="text-rose-500">Disconnected</span>
                    </>
                  )}
                </div>
              </div>
              <span className="text-[10px] text-slate-500 font-mono tracking-wider">
                ID: {roomId}
              </span>
            </div>
          </div>

          {/* Active Collaborators & Action Buttons */}
          <div className="flex items-center flex-wrap gap-3">
            {/* Collaborators list */}
            <div className="flex items-center gap-1 bg-slate-200/30 dark:bg-slate-900/40 border border-slate-250/20 dark:border-slate-850 px-2.5 py-1.5 rounded-xl">
              <Users className="h-4 w-4 text-slate-400 pr-0.5" />
              <div className="flex -space-x-2">
                {activeUsers.slice(0, 4).map((usr, i) => (
                  <div
                    key={usr.userId || i}
                    className="h-6 w-6 rounded-full border-2 border-slate-900 flex items-center justify-center text-[10px] font-bold text-white shadow-sm cursor-help select-none"
                    style={{ backgroundColor: usr.color }}
                    title={usr.username}
                  >
                    {usr.username.substring(0, 2).toUpperCase()}
                  </div>
                ))}
              </div>
              {activeUsers.length > 4 && (
                <span className="text-[10px] font-bold text-slate-400 pl-1.5">
                  +{activeUsers.length - 4} more
                </span>
              )}
            </div>

            {/* Quick Export to PDF/HTML */}
            <button
              onClick={handleExportPDF}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-800 bg-dark-900/40 hover:bg-dark-900 text-slate-300 hover:text-white text-xs font-semibold active:scale-95 transition-all duration-200"
              title="Download page text as high-fidelity export file"
            >
              <Download className="h-4 w-4" />
              Export
            </button>

            {/* Invite Collaborator trigger */}
            <button
              onClick={() => setIsInviteOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold active:scale-95 transition-all shadow-md glow-indigo"
            >
              <Share2 className="h-4 w-4" />
              Invite Team
            </button>
          </div>

        </div>
      </header>

      {/* Main collaboration dashboard Workspace Grid */}
      <main className="flex-grow grid grid-cols-1 xl:grid-cols-12 gap-6 p-4 sm:p-6 max-w-7xl w-full mx-auto font-sans h-full">
        
        {/* Real-time Document and Whiteboard Sync Grid (9 Column block) */}
        <div className="xl:col-span-8 flex flex-col space-y-6">
          
          {/* Tab switches for small screens/preference Swappers */}
          <div className="flex items-center bg-slate-200/50 dark:bg-slate-900/50 p-1 rounded-xl w-fit border border-slate-200/10">
            <button
              onClick={() => setActiveTab('split')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'split'
                  ? 'bg-white dark:bg-dark-950 text-indigo-500 dark:text-white shadow-md'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Wifi className="h-3.5 w-3.5 pr-0.5" />
              Split Screen
            </button>
            <button
              onClick={() => setActiveTab('editor')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'editor'
                  ? 'bg-white dark:bg-dark-950 text-indigo-500 dark:text-white shadow-md'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <FileText className="h-3.5 w-3.5 pr-0.5" />
              Document Only
            </button>
            <button
              onClick={() => setActiveTab('whiteboard')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'whiteboard'
                  ? 'bg-white dark:bg-dark-950 text-indigo-500 dark:text-white shadow-md'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Palette className="h-3.5 w-3.5 pr-0.5" />
              Whiteboard Only
            </button>
          </div>

          {/* Sync Components Grid */}
          <div className="grid grid-cols-1 gap-6 flex-grow">
            {/* 1. DOCUMENT EDITOR COMPONENT */}
            {(activeTab === 'split' || activeTab === 'editor') && (
              <div className={`${activeTab === 'split' ? 'h-[360px]' : 'h-[500px]'}`}>
                <DocumentEditor
                  roomId={roomId}
                  text={documentText}
                  onTextChange={setDocumentText}
                  cursors={cursors}
                  socket={socketRef.current}
                  typingStatus={getTypingFeedback()}
                />
              </div>
            )}

            {/* 2. SHARED WHITEBOARD CANVAS COMPONENT */}
            {(activeTab === 'split' || activeTab === 'whiteboard') && (
              <div className={`${activeTab === 'split' ? 'h-[360px]' : 'h-[500px]'}`}>
                <Whiteboard
                  roomId={roomId}
                  drawingHistory={drawingHistory}
                  onStrokeDraw={(stroke) => setDrawingHistory(prev => [...prev, stroke])}
                  cursors={cursors}
                  socket={socketRef.current}
                />
              </div>
            )}
          </div>
        </div>

        {/* AI Assistant panel (4 Column block) */}
        <div className="xl:col-span-4 h-full xl:max-h-[800px]">
          <AiAssistant
            token={token}
            documentContent={documentText}
            onInjectText={handleInjectText}
          />
        </div>

      </main>
    </div>
  );
}
