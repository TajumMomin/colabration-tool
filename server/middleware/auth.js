import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getDBMode, localDb } from '../database.js';

export const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authorization token required' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_collab_secret_123');
    req.userId = decoded.userId;

    let user;
    if (getDBMode()) {
      user = await localDb.findUserById(req.userId);
    } else {
      user = await User.findById(req.userId).select('-password');
    }

    if (!user) {
      return res.status(401).json({ message: 'User session invalid' });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('Authentication JWT error:', err.message);
    return res.status(401).json({ message: 'Session expired or invalid token' });
  }
};
