import express from 'express';
import pool from '../db.js';

const router = express.Router();

// === GET Seat Map for a Showtime ===
// This will handle /api/showtimes/1 (or any showtime ID)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Get Showtime & Hall Details
    const [showtimeResult] = await pool.query(
      `SELECT 
        s.ShowtimeID, s.MovieHallID, s.StartTime,
        m.Title AS MovieTitle,
        t.Name AS TheaterName
      FROM Showtime s
      JOIN Movie m ON s.MovieID = m.MovieID
      JOIN MovieHall h ON s.MovieHallID = h.MovieHallID
      JOIN Theater t ON h.TheaterID = t.TheaterID
      WHERE s.ShowtimeID = ?`,
      [id]
    );

    if (showtimeResult.length === 0) {
      return res.status(404).json({ error: 'Showtime not found.' });
    }
    const showtime = showtimeResult[0];

    // 2. Get all seats for that hall
    const [allSeats] = await pool.query(
      'SELECT SeatID, SeatRow, SeatNumber FROM Seat WHERE MovieHallID = ? ORDER BY SeatRow, SeatNumber',
      [showtime.MovieHallID]
    );

    // 3. Get all BOOKED seats for THIS showtime
    const [bookedSeats] = await pool.query(
      `SELECT s.SeatID 
       FROM BookingDetails bd
       JOIN Booking b ON bd.BookingID = b.BookingID
       JOIN Seat s ON bd.SeatID = s.SeatID
       WHERE b.ShowtimeID = ?`,
      [id]
    );
    
    // Create a simple array of just the booked SeatID numbers
    const bookedSeatIds = bookedSeats.map(seat => seat.SeatID);

    // 4. Combine the data
    const seatsWithStatus = allSeats.map(seat => ({
      ...seat,
      isBooked: bookedSeatIds.includes(seat.SeatID),
    }));

    // 5. Send the final response
    res.status(200).json({
      showtime: showtime,
      seats: seatsWithStatus,
    });

  } catch (error) {
    console.error('Error fetching seat map:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

export default router;