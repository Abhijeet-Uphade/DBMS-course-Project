import express from 'express';
import pool from '../db.js';
import { isAdmin } from '../middleware/authMiddleware.js'; // Import our check

const router = express.Router();

// === MOVIE MANAGEMENT ===
router.post('/movies', isAdmin, async (req, res) => {
  try {
    const { title, synopsis, genre, language, duration, trailerURL, ImageURL } = req.body;
    await pool.query(
      `INSERT INTO Movie (Title, Synopsis, Genre, Language, Duration, TrailerURL, ImageURL)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [title, synopsis, genre, language, duration, trailerURL, ImageURL]
    );
    res.status(201).json({ message: 'Movie added successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Error adding movie.' });
  }
});

// === UPDATE A MOVIE ===
router.put('/movies/:id', isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    // ADDED ImageURL
    const { title, synopsis, genre, language, duration, trailerURL, ImageURL } = req.body;
    await pool.query(
      `UPDATE Movie SET 
         Title = ?, Synopsis = ?, Genre = ?, Language = ?, Duration = ?, TrailerURL = ?, ImageURL = ?
       WHERE MovieID = ?`,
      [title, synopsis, genre, language, duration, trailerURL, ImageURL, id]
    );
    res.status(200).json({ message: 'Movie updated successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Error updating movie.' });
  }
});

// === DELETE A MOVIE ===
router.delete('/movies/:id', isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM Movie WHERE MovieID = ?', [id]);
    res.status(200).json({ message: 'Movie deleted successfully.' });
  } catch (error) {
    // Handle foreign key constraint (e.g., movie has showtimes)
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'Cannot delete movie. It is linked to showtimes.' });
    }
    res.status(500).json({ error: 'Error deleting movie.' });
  }
});

// === VENUE MANAGEMENT ===
router.post('/venues', isAdmin, async (req, res) => {
  try {
    // ADDED ImageURL
    const { name, location, description, capacity, pricePerSlot, ImageURL } = req.body;
    await pool.query(
      `INSERT INTO Venue (Name, Location, Description, Capacity, PricePerSlot, ImageURL)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, location, description, capacity, pricePerSlot, ImageURL]
    );
    res.status(201).json({ message: 'Venue added successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Error adding venue.' });
  }
});

// === UPDATE A VENUE ===
router.put('/venues/:id', isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    // ADDED ImageURL
    const { name, location, description, capacity, pricePerSlot, ImageURL } = req.body;
    await pool.query(
      `UPDATE Venue SET 
         Name = ?, Location = ?, Description = ?, Capacity = ?, PricePerSlot = ?, ImageURL = ?
       WHERE VenueID = ?`,
      [name, location, description, capacity, pricePerSlot, ImageURL, id]
    );
    res.status(200).json({ message: 'Venue updated successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Error updating venue.' });
  }
});

// === DELETE A VENUE ===
router.delete('/venues/:id', isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM Venue WHERE VenueID = ?', [id]);
    res.status(200).json({ message: 'Venue deleted successfully.' });
  } catch (error) {
    // Handle foreign key constraint (e.g., venue has bookings)
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'Cannot delete venue. It is linked to bookings.' });
    }
    res.status(500).json({ error: 'Error deleting venue.' });
  }
});

// --- Helper: Get default dates ---
const getDefaultDates = () => {
  // Default to the last 30 days
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(endDate.getDate() - 30);
  
  // Format as 'YYYY-MM-DD'
  const end = endDate.toISOString().split('T')[0];
  const start = startDate.toISOString().split('T')[0];
  
  // Add time for full day range
  return {
    start: `${start} 00:00:00`,
    end: `${end} 23:59:59`
  };
};

// === ANALYSIS: Get Revenue by Movie ===
router.get('/analysis/revenue-by-movie', async (req, res) => {
  try {
    let { start, end } = req.query;
    if (!start || !end) {
      ({ start, end } = getDefaultDates());
    } else {
      // Ensure full day range
      start = `${start} 00:00:00`;
      end = `${end} 23:59:59`;
    }

    const [rows] = await pool.query(
      `SELECT m.Title, SUM(b.TotalPrice) AS TotalRevenue
       FROM Booking b
       JOIN Showtime s ON b.ShowtimeID = s.ShowtimeID
       JOIN Movie m ON s.MovieID = m.MovieID
       WHERE b.BookingTime BETWEEN ? AND ?
       GROUP BY m.Title
       ORDER BY TotalRevenue DESC`,
      [start, end]
    );
    res.status(200).json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching movie revenue.' });
  }
});

// === ANALYSIS: Get Bookings by Venue ===
router.get('/analysis/bookings-by-venue', async (req, res) => {
  try {
    let { start, end } = req.query;
    if (!start || !end) {
      ({ start, end } = getDefaultDates());
      // Venue booking uses EventDate, which has no time
      start = start.split(' ')[0];
      end = end.split(' ')[0];
    }

    const [rows] = await pool.query(
      `SELECT v.Name, COUNT(vb.VenueBookingID) AS TotalBookings
       FROM VenueBooking vb
       JOIN Venue v ON vb.VenueID = v.VenueID
       WHERE vb.EventDate BETWEEN ? AND ?
       GROUP BY v.Name
       ORDER BY TotalBookings DESC`,
      [start, end]
    );
    res.status(200).json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching venue bookings.' });
  }
});

// === ANALYSIS: Get Recent Bookings ===
router.get('/analysis/recent-bookings', async (req, res) => {
  try {
    let { start, end } = req.query;
    if (!start || !end) {
      ({ start, end } = getDefaultDates());
    } else {
      start = `${start} 00:00:00`;
      end = `${end} 23:59:59`;
    }

    const [rows] = await pool.query(
      `SELECT b.BookingID, u.Username, m.Title, b.BookingTime, b.TotalPrice
       FROM Booking b
       JOIN User u ON b.UserID = u.UserID
       JOIN Showtime s ON b.ShowtimeID = s.ShowtimeID
       JOIN Movie m ON s.MovieID = m.MovieID
       WHERE b.BookingTime BETWEEN ? AND ?
       ORDER BY b.BookingTime DESC
       LIMIT 10`,
      [start, end]
    );
    res.status(200).json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching recent bookings.' });
  }
});

// === GET ALL SHOWTIMES (for the admin list) ===
// This is a complex join to get all the readable names
router.get('/showtimes', async (req, res) => {
  try {
    const [showtimes] = await pool.query(
      `SELECT 
        st.ShowtimeID, 
        st.StartTime,
        m.Title AS MovieTitle,
        t.Name AS TheaterName,
        h.HallName
      FROM Showtime st
      JOIN Movie m ON st.MovieID = m.MovieID
      JOIN MovieHall h ON st.MovieHallID = h.MovieHallID
      JOIN Theater t ON h.TheaterID = t.TheaterID
      WHERE st.StartTime > NOW()
      ORDER BY st.StartTime ASC`
    );
    res.status(200).json(showtimes);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching showtimes.' });
  }
});

// === ADD A NEW SHOWTIME ===
router.post('/showtimes', isAdmin, async (req, res) => {
  try {
    const { movieId, movieHallId, startTime, pricePerSeat } = req.body;
    
    await pool.query(
      `INSERT INTO Showtime (MovieID, MovieHallID, StartTime, PricePerSeat)
       VALUES (?, ?, ?, ?)`,
      [movieId, movieHallId, startTime, pricePerSeat]
    );
    
    res.status(201).json({ message: 'Showtime added successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error adding showtime.' });
  }
});

// === DELETE A SHOWTIME ===
router.delete('/showtimes/:id', isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM Showtime WHERE ShowtimeID = ?', [id]);
    res.status(200).json({ message: 'Showtime deleted successfully.' });
  } catch (error) {
     // Handle foreign key constraint (e.g., showtime has bookings)
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'Cannot delete showtime. It has active bookings.' });
    }
    res.status(500).json({ error: 'Error deleting showtime.' });
  }
});

export default router;