import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, API_BASE_URL } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import { Plus, Compass, Keyboard, FileText, Calendar, ArrowRight, Loader2, RefreshCw, Database } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Dashboard() {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbMode, setDbMode] = useState('');
  
  // Creation States
  const [isCreating, setIsCreating] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [createLoading, setCreateLoading] = useState(false);

  // Joining States
  const [joinCode, setJoinCode] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState('');

  // Protect Router
  useEffect(() => {
    if (!user && !localStorage.getItem('collab_token')) {
      navigate('/auth');
    }
  }, [user, navigate]);

  const fetchRooms = async () => {
    if (!token) return;
    setLoading(true);
    try {
      // 1. Fetch Rooms list
      const res = await fetch(`${API_BASE_URL}/api/rooms`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setRooms(data);
      }

      // 2. Fetch DB status
      const statusRes = await fetch(`${API_BASE_URL}/api/status`);
      const statusData = await statusRes.json();
      if (statusRes.ok) {
        setDbMode(statusData.databaseMode);
      }
    } catch (err) {
      console.error('Error fetching rooms:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, [token]);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!newRoomName.trim() || createLoading) return;

    setCreateLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/rooms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newRoomName })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      setNewRoomName('');
      setIsCreating(false);
      
      // Navigate straight into the new workspace
      navigate(`/workspace/${data.roomId}`);
    } catch (err) {
      alert(err.message || 'Error establishing workspace');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!joinCode.trim() || joinLoading) return;

    setJoinLoading(true);
    setJoinError('');

    try {
      const code = joinCode.trim().toUpperCase();
      const res = await fetch(`${API_BASE_URL}/api/rooms/${code}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Room code is invalid.');
      }

      // Redirect into workspace room
      navigate(`/workspace/${code}`);
    } catch (err) {
      setJoinError(err.message);
    } finally {
      setJoinLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-dark-950 text-slate-100 selection:bg-indigo-500">
      <Navbar />

      <div className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 font-sans">
        
        {/* Dynamic Greeting Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl glass-card border border-slate-200/10">
          <div>
            <h1 className="text-2xl font-black text-white">
              Welcome back, {user?.username || 'Collaborator'}!
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Create a new room or join your peers with an invite code.
            </p>
          </div>

          {/* Database Adapter Status Pill */}
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-slate-200/5 bg-slate-900/50 text-[10px] font-bold text-slate-400">
            <Database className="h-3.5 w-3.5 text-indigo-400" />
            <span>DB MODE: {dbMode || 'Active adapter loading...'}</span>
          </div>
        </div>

        {/* Dashboard Grid split */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main workspace rooms catalog */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Compass className="h-4.5 w-4.5 text-indigo-400" />
                <h2 className="text-lg font-bold text-slate-200">Your Active Rooms</h2>
              </div>
              
              <button
                onClick={() => fetchRooms()}
                className="p-1.5 rounded-lg border border-slate-800 bg-dark-900/50 text-slate-400 hover:text-white hover:bg-dark-900 active:scale-95 transition-all"
                title="Refresh rooms"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3 border border-slate-200/5 bg-dark-900/10 rounded-2xl">
                <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
                <span className="text-xs text-slate-500 animate-pulse">Syncing collaboration logs...</span>
              </div>
            ) : rooms.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 px-4 text-center border border-dashed border-slate-200/15 bg-dark-900/10 rounded-2xl space-y-4">
                <FileText className="h-10 w-10 text-slate-600 animate-bounce" />
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-350">No workspaces established</h3>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Create a new workspace using the right-side controller card to start drafting files.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {rooms.map((room) => (
                  <motion.div
                    key={room.id || room.roomId}
                    whileHover={{ y: -3 }}
                    className="rounded-xl border border-slate-200/5 bg-slate-900/40 p-5 hover:border-indigo-500/30 flex flex-col justify-between h-[155px] hover:bg-slate-900/80 transition-all cursor-pointer group"
                    onClick={() => navigate(`/workspace/${room.roomId}`)}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-indigo-400 tracking-wider bg-indigo-500/10 px-2 py-0.5 rounded-md">
                          ROOM {room.roomId}
                        </span>
                        <span className="text-[10px] text-slate-500 flex items-center gap-1 font-mono">
                          <Calendar className="h-3 w-3" />
                          {new Date(room.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                      
                      <h3 className="text-sm font-extrabold text-slate-200 group-hover:text-indigo-400 transition-colors truncate">
                        {room.name}
                      </h3>
                      
                      <p className="text-[11px] text-slate-500 truncate line-clamp-2">
                        {room.document ? room.document.substring(0, 75) : 'Empty document canvas'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-200/5 pt-3 mt-3 text-[10px] font-semibold text-slate-400">
                      <span>By: {room.creator}</span>
                      <span className="flex items-center gap-0.5 text-indigo-500 group-hover:underline">
                        Enter Workspace
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {/* Sidebar Controls Card (Create and Join) */}
          <div className="space-y-6">
            
            {/* CARD 1: JOIN WITH INVITATION CODE */}
            <div className="rounded-2xl border border-slate-200/10 bg-slate-900/40 p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Keyboard className="h-5 w-5 text-pink-500 animate-pulse" />
                <h3 className="text-sm font-extrabold text-slate-200">
                  Join Workspace Room
                </h3>
              </div>
              <p className="text-xs text-slate-400">
                Type the alphanumeric invite code given to you by a team member.
              </p>

              {joinError && (
                <div className="px-3.5 py-2 border border-rose-500/20 bg-rose-500/10 rounded-xl text-rose-500 text-[11px] font-medium leading-relaxed">
                  ⚠️ {joinError}
                </div>
              )}

              <form onSubmit={handleJoinRoom} className="space-y-3">
                <input
                  type="text"
                  placeholder="e.g. ROOM CODE"
                  value={joinCode}
                  onChange={(e) => {
                    setJoinCode(e.target.value);
                    if (joinError) setJoinError('');
                  }}
                  required
                  className="w-full text-center font-mono font-bold tracking-widest bg-slate-100 dark:bg-slate-950/60 border border-slate-200/50 dark:border-slate-800 rounded-xl py-2.5 text-sm uppercase placeholder:normal-case placeholder:font-sans placeholder:tracking-normal placeholder:font-medium text-slate-800 dark:text-indigo-400 focus:outline-none focus:border-indigo-500"
                />
                
                <button
                  type="submit"
                  disabled={joinLoading}
                  className="w-full py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 active:scale-95 text-white text-xs font-bold transition-all shadow-md"
                >
                  {joinLoading ? 'Accessing Room...' : 'Join Active Workspace'}
                </button>
              </form>
            </div>

            {/* CARD 2: ESTABLISH A NEW ROOM */}
            <div className="rounded-2xl border border-slate-200/10 bg-slate-900/40 p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-indigo-500 animate-bounce" />
                <h3 className="text-sm font-extrabold text-slate-200">
                  Create Workspace Room
                </h3>
              </div>
              <p className="text-xs text-slate-400">
                Deploy a new canvas session with an independent character sync pad.
              </p>

              <form onSubmit={handleCreateRoom} className="space-y-3">
                <input
                  type="text"
                  placeholder="e.g. Project Q3 Sprint Notes"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  required
                  className="w-full bg-slate-100 dark:bg-slate-950/60 border border-slate-200/50 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
                
                <button
                  type="submit"
                  disabled={createLoading}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs font-bold transition-all shadow-md glow-indigo"
                >
                  {createLoading ? 'Establishing Session...' : 'Deploy Collaboration Room'}
                </button>
              </form>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
