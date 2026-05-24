import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const FALLBACK_DB_PATH = path.join(__dirname, 'data', 'db_fallback.json');

// Ensure data folder exists
const ensureFallbackDir = () => {
  const dir = path.dirname(FALLBACK_DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(FALLBACK_DB_PATH)) {
    fs.writeFileSync(FALLBACK_DB_PATH, JSON.stringify({ users: [], rooms: [] }, null, 2));
  }
};

class LocalJSONDatabase {
  constructor() {
    ensureFallbackDir();
  }

  read() {
    try {
      const data = fs.readFileSync(FALLBACK_DB_PATH, 'utf8');
      return JSON.parse(data);
    } catch (err) {
      console.error('Error reading local fallback DB, resetting:', err);
      return { users: [], rooms: [] };
    }
  }

  write(data) {
    try {
      fs.writeFileSync(FALLBACK_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
    } catch (err) {
      console.error('Error writing to fallback DB:', err);
    }
  }

  // Auth Operations
  async findUserByEmail(email) {
    const db = this.read();
    return db.users.find(u => u.email === email.toLowerCase());
  }

  async findUserById(id) {
    const db = this.read();
    return db.users.find(u => u.id === id);
  }

  async createUser(user) {
    const db = this.read();
    const newUser = {
      id: Math.random().toString(36).substring(2, 11),
      ...user,
      email: user.email.toLowerCase(),
      createdAt: new Date().toISOString()
    };
    db.users.push(newUser);
    this.write(db);
    return newUser;
  }

  // Room Operations
  async findRoomById(roomId) {
    const db = this.read();
    return db.rooms.find(r => r.id === roomId || r.roomId === roomId);
  }

  async createRoom(roomData) {
    const db = this.read();
    const newRoom = {
      id: roomData.roomId || Math.random().toString(36).substring(2, 9),
      roomId: roomData.roomId || Math.random().toString(36).substring(2, 9),
      name: roomData.name || 'Untitled Room',
      document: roomData.document || '',
      drawingHistory: roomData.drawingHistory || [],
      chatHistory: roomData.chatHistory || [],
      creator: roomData.creator,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    db.rooms.push(newRoom);
    this.write(db);
    return newRoom;
  }

  async updateRoomDocument(roomId, text) {
    const db = this.read();
    const index = db.rooms.findIndex(r => r.id === roomId || r.roomId === roomId);
    if (index !== -1) {
      db.rooms[index].document = text;
      db.rooms[index].updatedAt = new Date().toISOString();
      this.write(db);
      return db.rooms[index];
    }
    return null;
  }

  async updateRoomDrawing(roomId, drawStroke) {
    const db = this.read();
    const index = db.rooms.findIndex(r => r.id === roomId || r.roomId === roomId);
    if (index !== -1) {
      if (!db.rooms[index].drawingHistory) {
        db.rooms[index].drawingHistory = [];
      }
      db.rooms[index].drawingHistory.push(drawStroke);
      db.rooms[index].updatedAt = new Date().toISOString();
      this.write(db);
      return db.rooms[index];
    }
    return null;
  }

  async clearRoomDrawing(roomId) {
    const db = this.read();
    const index = db.rooms.findIndex(r => r.id === roomId || r.roomId === roomId);
    if (index !== -1) {
      db.rooms[index].drawingHistory = [];
      db.rooms[index].updatedAt = new Date().toISOString();
      this.write(db);
      return db.rooms[index];
    }
    return null;
  }

  async saveRoomChat(roomId, message) {
    const db = this.read();
    const index = db.rooms.findIndex(r => r.id === roomId || r.roomId === roomId);
    if (index !== -1) {
      if (!db.rooms[index].chatHistory) {
        db.rooms[index].chatHistory = [];
      }
      db.rooms[index].chatHistory.push(message);
      db.rooms[index].updatedAt = new Date().toISOString();
      this.write(db);
      return db.rooms[index];
    }
    return null;
  }

  async listAllRooms() {
    const db = this.read();
    return db.rooms;
  }
}

export const localDb = new LocalJSONDatabase();
let isUsingFallback = false;

export const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.warn('\x1b[33m%s\x1b[0m', '⚠️  No MONGO_URI specified in environment. Activating resilient local file database fallback.');
    isUsingFallback = true;
    return { isFallback: true };
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB successfully.');
    return { isFallback: false };
  } catch (err) {
    console.error('\x1b[31m%s\x1b[0m', '❌ MongoDB connection error:', err.message);
    console.warn('\x1b[33m%s\x1b[0m', '⚠️  Falling back to resilient local file database.');
    isUsingFallback = true;
    return { isFallback: true };
  }
};

export const getDBMode = () => isUsingFallback;
