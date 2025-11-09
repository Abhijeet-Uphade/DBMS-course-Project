import express from 'express';
import bcrypt from 'bcrypt';
import pool from '../db.js'; // Note the '../' to go up one folder

const router = express.Router();
const saltRounds = 10;

// === User Registration ===
router.post('/register', async (req, res) => {
  try {
    // 1. Get data from the request
    const { name, username, email, phone, password } = req.body;

    // 2. Hash the password
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 3. Insert the new user
    const [result] = await pool.query(
      'INSERT INTO User (Name, Username, Email, Phone, PasswordHash, Role) VALUES (?, ?, ?, ?, ?, ?)',
      [name, username, email, phone, passwordHash, 'user']
    );

    // 4. Send success response
    res.status(201).json({ 
      message: 'User registered successfully', 
      userId: result.insertId 
    });

  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Username or Email already exists.' });
    }
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Server error during registration.' });
  }
});

// === User Login ===
router.post('/login', async (req, res) => {
  try {
    // 1. Get data from request
    const { username, password } = req.body;

    // 2. Find the user
    const [users] = await pool.query(
      'SELECT UserID, Username, PasswordHash, Role FROM User WHERE Username = ?',
      [username]
    );

    // 3. Check if user exists
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const user = users[0];

    // 4. Compare passwords
    const isMatch = await bcrypt.compare(password, user.PasswordHash);

    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    // 5. Login successful
    res.status(200).json({
      message: 'Login successful',
      user: {
        userId: user.UserID,
        username: user.Username,
        role: user.Role
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login.' });
  }
});

export default router;