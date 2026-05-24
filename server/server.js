import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import { connectDB, getDBMode, localDb } from './database.js';
import Room from './models/Room.js';
import authRoutes from './routes/auth.js';
import roomRoutes from './routes/rooms.js';
import aiRoutes from './routes/ai.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*', // Allow all origins for local validation
    methods: ['GET', 'POST']
  }
});

// MIDDLEWARE
app.use(cors());
app.use(express.json());

// API ROUTES
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/ai', aiRoutes);

// HEALTCHECK / INFOPAGE
app.get('/api/status', (req, res) => {
  res.json({
    status: 'online',
    databaseMode: getDBMode() ? 'Resilient JSON Fallback' : 'MongoDB Connection Active',
    time: new Date().toISOString()
  });
});

// STATIC ASSETS (Fallback directory setup)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// SOCKET.IO REAL-TIME ENGINE
// We keep track of socket connections per room to manage active users lists
const roomCollaborators = new Map(); // roomId -> Map(socketId -> { userId, username, color })

io.on('connection', (socket) => {
  console.log(`🔌 New client connected: ${socket.id}`);

  // JOIN ROOM
  socket.on('join-room', async ({ roomId, user }) => {
    if (!roomId || !user) return;
    
    const formattedRoomId = roomId.toUpperCase();
    socket.join(formattedRoomId);
    
    // Assign a beautiful unique fluorescent avatar color
    const colors = [
      '#FF5733', '#33FF57', '#3357FF', '#F3FF33', 
      '#FF33F3', '#33FFF3', '#FFAF33', '#33FFAF',
      '#8D33FF', '#FF338D', '#00FFCC', '#FFCC00'
    ];
    const color = colors[Math.floor(Math.random() * colors.length)];

    // Register active user in our in-memory list
    if (!roomCollaborators.has(formattedRoomId)) {
      roomCollaborators.set(formattedRoomId, new Map());
    }
    
    roomCollaborators.get(formattedRoomId).set(socket.id, {
      userId: user.id || user._id,
      username: user.username,
      color
    });

    const activeUsers = Array.from(roomCollaborators.get(formattedRoomId).values());
    console.log(`👤 User ${user.username} joined room: ${formattedRoomId}`);

    // Broadcast user joined to other clients (and update the user list)
    io.to(formattedRoomId).emit('user-joined', {
      user: { userId: user.id || user._id, username: user.username, color },
      activeUsers
    });

    // Provide the joining user with the latest saved state of document and whiteboard
    try {
      const isFallback = getDBMode();
      let room;
      if (isFallback) {
        room = await localDb.findRoomById(formattedRoomId);
      } else {
        room = await Room.findOne({ roomId: formattedRoomId });
      }

      if (room) {
        socket.emit('init-state', {
          document: room.document || '',
          drawingHistory: room.drawingHistory || [],
          chatHistory: room.chatHistory || []
        });
      }
    } catch (err) {
      console.error('Error fetching init state for joined user:', err);
    }
  });

  // TEXT EDITOR SYNC
  socket.on('doc-change', async ({ roomId, text }) => {
    if (!roomId) return;
    const formattedRoomId = roomId.toUpperCase();
    
    // Broadcast text modifications to all OTHER users in the room
    socket.to(formattedRoomId).emit('doc-update', { text });

    // Persist document text changes to the database
    try {
      if (getDBMode()) {
        await localDb.updateRoomDocument(formattedRoomId, text);
      } else {
        await Room.findOneAndUpdate(
          { roomId: formattedRoomId },
          { document: text, updatedAt: new Date() }
        );
      }
    } catch (err) {
      console.error('Error auto-saving document:', err.message);
    }
  });

  // DRAWING CANVAS STROKE SYNC
  socket.on('draw-stroke', async ({ roomId, stroke }) => {
    if (!roomId || !stroke) return;
    const formattedRoomId = roomId.toUpperCase();

    // Broadcast drawing action to all OTHER users in the room
    socket.to(formattedRoomId).emit('draw-update', stroke);

    // Save whiteboard action to room drawing history
    try {
      if (getDBMode()) {
        await localDb.updateRoomDrawing(formattedRoomId, stroke);
      } else {
        await Room.findOneAndUpdate(
          { roomId: formattedRoomId },
          { $push: { drawingHistory: stroke }, updatedAt: new Date() }
        );
      }
    } catch (err) {
      console.error('Error saving stroke history:', err.message);
    }
  });

  // CLEAR WHITEBOARD
  socket.on('canvas-clear', async ({ roomId }) => {
    if (!roomId) return;
    const formattedRoomId = roomId.toUpperCase();

    // Reset whiteboard canvas for all room members
    io.to(formattedRoomId).emit('canvas-clear-update');

    // Wipe drawing history from database
    try {
      if (getDBMode()) {
        await localDb.clearRoomDrawing(formattedRoomId);
      } else {
        await Room.findOneAndUpdate(
          { roomId: formattedRoomId },
          { drawingHistory: [], updatedAt: new Date() }
        );
      }
    } catch (err) {
      console.error('Error wiping canvas history:', err.message);
    }
  });

  // LIVE CURSOR COORDINATES
  socket.on('cursor-move', ({ roomId, cursor }) => {
    if (!roomId || !cursor) return;
    const formattedRoomId = roomId.toUpperCase();

    // Retrieve moving user details
    const roomUsers = roomCollaborators.get(formattedRoomId);
    if (!roomUsers || !roomUsers.has(socket.id)) return;

    const userDetails = roomUsers.get(socket.id);

    // Relay coords & username tag to other room users
    socket.to(formattedRoomId).emit('cursor-update', {
      userId: userDetails.userId,
      username: userDetails.username,
      color: userDetails.color,
      cursor
    });
  });

  // TYPING STATE SYNC
  socket.on('typing-state', ({ roomId, isTyping }) => {
    if (!roomId) return;
    const formattedRoomId = roomId.toUpperCase();

    const roomUsers = roomCollaborators.get(formattedRoomId);
    if (!roomUsers || !roomUsers.has(socket.id)) return;

    const userDetails = roomUsers.get(socket.id);

    // Broadcast indicator state (user typing/stopped)
    socket.to(formattedRoomId).emit('typing-update', {
      userId: userDetails.userId,
      username: userDetails.username,
      isTyping
    });
  });

  // SEND CHAT MESSAGE
  socket.on('send-message', async ({ roomId, message }) => {
    if (!roomId || !message) return;
    const formattedRoomId = roomId.toUpperCase();

    const roomUsers = roomCollaborators.get(formattedRoomId);
    if (!roomUsers || !roomUsers.has(socket.id)) return;

    const userDetails = roomUsers.get(socket.id);
    const chatMsg = {
      userId: userDetails.userId,
      username: userDetails.username,
      text: message,
      timestamp: new Date().toISOString()
    };

    // Broadcast text chat to everyone in the room
    io.to(formattedRoomId).emit('message-update', chatMsg);

    // Save chat message in database
    try {
      if (getDBMode()) {
        await localDb.saveRoomChat(formattedRoomId, chatMsg);
      } else {
        await Room.findOneAndUpdate(
          { roomId: formattedRoomId },
          { $push: { chatHistory: chatMsg }, updatedAt: new Date() }
        );
      }
    } catch (err) {
      console.error('Error saving chat message:', err.message);
    }
  });

  // CLIENT DISCONNECT
  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
    
    // Find the room the disconnected socket was residing in
    for (const [roomId, usersMap] of roomCollaborators.entries()) {
      if (usersMap.has(socket.id)) {
        const leftUser = usersMap.get(socket.id);
        usersMap.delete(socket.id);
        
        const activeUsers = Array.from(usersMap.values());
        console.log(`👤 User ${leftUser.username} disconnected from room: ${roomId}`);

        // Notify other room users
        io.to(roomId).emit('user-left', {
          userId: leftUser.userId,
          username: leftUser.username,
          activeUsers
        });

        if (usersMap.size === 0) {
          roomCollaborators.delete(roomId);
        }
        break;
      }
    }
  });
});

// START EXPRESS + SOCKET SERVER
const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  httpServer.listen(PORT, () => {
    console.log(`🚀 Real-time server running at http://localhost:${PORT}`);
    console.log(`📡 WebSocket Gateway ready and listening for payloads.`);
  });
});
