import express from 'express';
import pool from '../db.js';

const router = express.Router();

// Get all movie halls for the admin dropdown
router.get('/movie-halls', async (req, res) => {
  try {
    const [halls] = await pool.query(
      `SELECT h.MovieHallID, t.Name, h.HallName
       FROM MovieHall h
       JOIN Theater t ON h.TheaterID = t.TheaterID
       ORDER BY t.Name, h.HallName`
    );
    res.status(200).json(halls);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching movie halls.' });
  }
});

export default router;