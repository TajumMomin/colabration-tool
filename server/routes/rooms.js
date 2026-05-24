import express from 'express';
import Room from '../models/Room.js';
import { authenticate } from '../middleware/auth.js';
import { getDBMode, localDb } from '../database.js';

const router = express.Router();

// GET ALL ROOMS (Authorized)
router.get('/', authenticate, async (req, res) => {
  try {
    const dbModeFallback = getDBMode();
    let rooms;

    if (dbModeFallback) {
      rooms = await localDb.listAllRooms();
    } else {
      rooms = await Room.find().sort({ updatedAt: -1 });
    }

    res.json(rooms);
  } catch (err) {
    console.error('Fetch rooms error:', err);
    res.status(500).json({ message: 'Error retrieving active rooms list' });
  }
});

// CREATE NEW ROOM (Authorized)
router.post('/', authenticate, async (req, res) => {
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ message: 'Room name is required' });
  }

  // Generate short unique alphanumeric room token
  const roomId = Math.random().toString(36).substring(2, 9).toUpperCase();

  try {
    const dbModeFallback = getDBMode();
    let savedRoom;

    const roomPayload = {
      roomId,
      name,
      creator: req.user.username,
      document: '',
      drawingHistory: [],
      chatHistory: []
    };

    if (dbModeFallback) {
      savedRoom = await localDb.createRoom(roomPayload);
    } else {
      const newRoom = new Room(roomPayload);
      savedRoom = await newRoom.save();
    }

    res.status(201).json(savedRoom);
  } catch (err) {
    console.error('Create room error:', err);
    res.status(500).json({ message: 'Error establishing a new collaboration room' });
  }
});

// GET ROOM DETAILS (Authorized)
router.get('/:roomId', authenticate, async (req, res) => {
  const { roomId } = req.params;

  try {
    const dbModeFallback = getDBMode();
    let room;

    if (dbModeFallback) {
      room = await localDb.findRoomById(roomId);
    } else {
      room = await Room.findOne({ roomId: roomId.toUpperCase() });
    }

    if (!room) {
      return res.status(404).json({ message: 'Collaboration room not found' });
    }

    res.json(room);
  } catch (err) {
    console.error('Fetch room by ID error:', err);
    res.status(500).json({ message: 'Error fetching room workspace data' });
  }
});

export default router;
