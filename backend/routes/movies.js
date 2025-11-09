import express from 'express';
import pool from '../db.js'; // Note the '../'

const router = express.Router();

// === GET All Movies ===
// This will be mounted at /api/movies
router.get('/', async (req, res) => {
  try {
    const [movies] = await pool.query('SELECT * FROM Movie');
    res.status(200).json(movies);
  } catch (error) {
    console.error('Error fetching movies:', error);
    res.status(500).json({ error: 'Server error while fetching movies.' });
  }
});

// === GET a Single Movie by ID ===
// Handles requests like /api/movies/1
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [movies] = await pool.query('SELECT * FROM Movie WHERE MovieID = ?', [id]);

    if (movies.length === 0) {
      return res.status(404).json({ error: 'Movie not found.' });
    }
    res.status(200).json(movies[0]); // Send the single movie object
  } catch (error) {
    console.error('Error fetching movie:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// === GET Showtimes for a Movie ===
// Handles requests like /api/movies/1/showtimes
router.get('/:id/showtimes', async (req, res) => {
  try {
    const { id } = req.params;
    
    // This is a complex JOIN query to get all the info we need
    const [showtimes] = await pool.query(
      `SELECT 
        st.ShowtimeID, 
        st.StartTime, 
        st.PricePerSeat,
        t.Name AS TheaterName,
        t.Location AS TheaterLocation,
        h.HallName
      FROM Showtime st
      JOIN MovieHall h ON st.MovieHallID = h.MovieHallID
      JOIN Theater t ON h.TheaterID = t.TheaterID
      WHERE st.MovieID = ? AND st.StartTime > NOW()
      ORDER BY t.Name, st.StartTime`,
      [id]
    );

    res.status(200).json(showtimes); // Send the list of showtimes
  } catch (error) {
    console.error('Error fetching showtimes:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

router.get('/list/all', async (req, res) => {
  try {
    const [movies] = await pool.query('SELECT MovieID, Title FROM Movie');
    res.status(200).json(movies);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching movie list.' });
  }
});

// We can add the search and filter logic here later if needed

export default router;