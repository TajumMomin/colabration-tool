import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getDBMode, localDb } from '../database.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_collab_secret_123';

// SIGNUP
router.post('/signup', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ message: 'All registration fields are required' });
  }

  try {
    const dbModeFallback = getDBMode();
    let existingUser;

    if (dbModeFallback) {
      existingUser = await localDb.findUserByEmail(email);
    } else {
      existingUser = await User.findOne({ email: email.toLowerCase() });
    }

    if (existingUser) {
      return res.status(400).json({ message: 'Email address already registered' });
    }

    // Hash Password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    let savedUser;
    if (dbModeFallback) {
      savedUser = await localDb.createUser({
        username,
        email: email.toLowerCase(),
        password: hashedPassword
      });
    } else {
      const newUser = new User({
        username,
        email: email.toLowerCase(),
        password: hashedPassword
      });
      savedUser = await newUser.save();
    }

    // Issue Token
    const token = jwt.sign(
      { userId: savedUser.id || savedUser._id, username: savedUser.username },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: savedUser.id || savedUser._id,
        username: savedUser.username,
        email: savedUser.email
      }
    });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const dbModeFallback = getDBMode();
    let user;

    if (dbModeFallback) {
      user = await localDb.findUserByEmail(email);
    } else {
      user = await User.findOne({ email: email.toLowerCase() });
    }

    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Verify Password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Issue Token
    const token = jwt.sign(
      { userId: user.id || user._id, username: user.username },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id || user._id,
        username: user.username,
        email: user.email
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error during login' });
  }
});

// GET CURRENT USER
router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const dbModeFallback = getDBMode();
    let user;

    if (dbModeFallback) {
      user = await localDb.findUserById(decoded.userId);
    } else {
      user = await User.findById(decoded.userId).select('-password');
    }

    if (!user) {
      return res.status(404).json({ message: 'User session not found' });
    }

    res.json({
      id: user.id || user._id,
      username: user.username,
      email: user.email
    });
  } catch (err) {
    res.status(401).json({ message: 'Token is invalid or expired' });
  }
});

export default router;
