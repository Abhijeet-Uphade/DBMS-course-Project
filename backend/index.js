import express from 'express';
import cors from 'cors';
import pool from './db.js';
import authRoutes from './routes/auth.js';
import movieRoutes from './routes/movies.js';
import venueRoutes from './routes/venues.js';
import userRoutes from './routes/users.js';
import showtimeRoutes from './routes/showtimes.js';
import bookingRoutes from './routes/bookings.js';
import adminRoutes from './routes/admin.js';
import theaterRoutes from './routes/theaters.js';

const app = express();
const port = 5000; 

// --- Middleware ---
app.use(cors()); 
app.use(express.json()); 

// --- Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/movies', movieRoutes);
app.use('/api/venues', venueRoutes);
app.use('/api/users', userRoutes);
app.use('/api/showtimes', showtimeRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/theaters', theaterRoutes);

// --- Test Routes (Added back) ---
app.get('/', (req, res) => {
  res.send('Hello from the Backend!');
});

app.get('/api/test_db', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 + 1 AS solution');
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Database error' });
  }
});

// --- Start the Server ---
app.listen(port, () => {
  console.log(`Backend server is running on http://localhost:${port}`);
});