import mongoose from 'mongoose';

const RoomSchema = new mongoose.Schema({
  roomId: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  document: {
    type: String,
    default: ''
  },
  drawingHistory: {
    type: Array,
    default: []
  },
  chatHistory: [
    {
      userId: String,
      username: String,
      text: String,
      timestamp: {
        type: Date,
        default: Date.now
      }
    }
  ],
  creator: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.models.Room || mongoose.model('Room', RoomSchema);
