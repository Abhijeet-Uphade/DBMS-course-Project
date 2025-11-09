import express from 'express';
import pool from '../db.js';

const router = express.Router();

// === CREATE A MOVIE BOOKING ===
router.post('/movie', async (req, res) => {
  const { userId, showtimeId, seatIds, totalPrice } = req.body;
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction(); // Start the transaction

    // --- Transaction Step 1 ---
    const [bookedSeats] = await connection.query(
      `SELECT bd.SeatID FROM Booking b
       JOIN BookingDetails bd ON b.BookingID = bd.BookingID
       WHERE b.ShowtimeID = ? AND bd.SeatID IN (?)
       FOR UPDATE`,
      [showtimeId, seatIds]
    );

    if (bookedSeats.length > 0) {
      await connection.rollback(); // Cancel
      return res.status(409).json({ error: 'Sorry, one or more selected seats are no longer available.' });
    }

    // --- Transaction Step 2 ---
    const [bookingResult] = await connection.query(
      'INSERT INTO Booking (UserID, ShowtimeID, TotalPrice, BookingTime) VALUES (?, ?, ?, NOW())',
      [userId, showtimeId, totalPrice]
    );
    const newBookingId = bookingResult.insertId;

    // --- Transaction Step 3 ---
    const bookingDetailsData = seatIds.map(seatId => [newBookingId, seatId]);
    await connection.query(
      'INSERT INTO BookingDetails (BookingID, SeatID) VALUES ?',
      [bookingDetailsData]
    );

    // --- Transaction Step 4 ---
    await connection.commit();
    
    res.status(201).json({ 
      message: 'Booking successful!', 
      bookingId: newBookingId 
    });

  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Booking transaction error:', error);
    res.status(500).json({ error: 'Server error during booking.' });
  } finally {
    if (connection) connection.release();
  }
});

// === CREATE A VENUE BOOKING ===
router.post('/venue', async (req, res) => {
  const { userId, venueId, eventDate, eventType, guestCount } = req.body;
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    // --- Transaction Step 1 ---
    const [bookedDates] = await connection.query(
      `SELECT EventDate FROM VenueBooking
       WHERE VenueID = ? AND EventDate = ?
       FOR UPDATE`,
      [venueId, eventDate]
    );

    if (bookedDates.length > 0) {
      await connection.rollback();
      return res.status(409).json({ error: 'Sorry, this date is no longer available.' });
    }

    // --- Transaction Step 2 ---
    const [bookingResult] = await connection.query(
      `INSERT INTO VenueBooking 
        (UserID, VenueID, EventDate, StartTime, EndTime, EventType, GuestCount) 
       VALUES (?, ?, ?, '09:00:00', '23:00:00', ?, ?)`,
      [userId, venueId, eventDate, eventType, guestCount]
    );

    // --- Transaction Step 3 ---
    await connection.commit();
    
    res.status(201).json({ 
      message: 'Venue booking successful!', 
      bookingId: bookingResult.insertId 
    });

  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Venue booking transaction error:', error);
    res.status(500).json({ error: 'Server error during booking.' });
  } finally {
    if (connection) connection.release();
  }
});

// === GET Single Movie Booking Details (for user) ===
router.get('/movie/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [bookingResult] = await pool.query(
      `SELECT 
        b.BookingID, b.TotalPrice, b.BookingTime,
        m.Title AS MovieTitle, t.Name AS TheaterName, s.StartTime
      FROM Booking b
      JOIN Showtime s ON b.ShowtimeID = s.ShowtimeID
      JOIN Movie m ON s.MovieID = m.MovieID
      JOIN MovieHall h ON s.MovieHallID = h.MovieHallID
      JOIN Theater t ON h.TheaterID = t.TheaterID
      WHERE b.BookingID = ?`,
      [id]
    );

    if (bookingResult.length === 0) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    const [seats] = await pool.query(
      `SELECT s.SeatRow, s.SeatNumber
       FROM BookingDetails bd
       JOIN Seat s ON bd.SeatID = s.SeatID
       WHERE bd.BookingID = ?
       ORDER BY s.SeatRow, s.SeatNumber`,
      [id]
    );

    res.status(200).json({
      booking: bookingResult[0],
      seats: seats
    });

  } catch (error) {
    console.error('Error fetching booking details:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// === CANCEL (DELETE) a Movie Booking ===
router.delete('/movie/:id', async (req, res) => {
  const { id } = req.params;
  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    await connection.query(
      'DELETE FROM BookingDetails WHERE BookingID = ?',
      [id]
    );
    
    const [deleteResult] = await connection.query(
      'DELETE FROM Booking WHERE BookingID = ?',
      [id]
    );

    if (deleteResult.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Booking not found.' });
    }

    await connection.commit();
    
    res.status(200).json({ message: 'Booking cancelled successfully.' });

  } catch (error) {
    if (connection) await connection.rollback();
    console.error('Error cancelling booking:', error);
    res.status(500).json({ error: 'Server error.' });
  } finally {
    if (connection) connection.release();
  }
});

// === CANCEL (DELETE) a Venue Booking ===
router.delete('/venue/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const [deleteResult] = await pool.query(
      'DELETE FROM VenueBooking WHERE VenueBookingID = ?',
      [id]
    );

    if (deleteResult.affectedRows === 0) {
      return res.status(404).json({ error: 'Venue booking not found.' });
    }
    
    res.status(200).json({ message: 'Venue booking cancelled successfully.' });

  } catch (error) {
    console.error('Error cancelling venue booking:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

export default router;