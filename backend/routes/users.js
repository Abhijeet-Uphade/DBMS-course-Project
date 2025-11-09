import express from 'express';
import pool from '../db.js';

const router = express.Router();

// === GET User Profile ===
// The :id will be the UserID
router.get('/profile/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Select all fields *except* the password hash
    const [users] = await pool.query(
      'SELECT UserID, Name, Username, Email, Phone FROM User WHERE UserID = ?',
      [id]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    res.status(200).json(users[0]); // Send the user's data

  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// === UPDATE User Profile ===
router.put('/profile/:id', async (req, res) => {
  try {
    const { id } = req.params;
    // Get the new data from the request body
    const { name, email, phone } = req.body; 

    await pool.query(
      'UPDATE User SET Name = ?, Email = ?, Phone = ? WHERE UserID = ?',
      [name, email, phone, id]
    );
    
    res.status(200).json({ message: 'Profile updated successfully.' });

  }
  catch (error){
    // Handle potential duplicate email
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email or Phone already in use.' });
    }
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// === GET All Bookings for a User ===
// Handles requests like /api/users/1/bookings
router.get('/:id/bookings', async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Get all MOVIE bookings
    const [movieBookings] = await pool.query(
      `SELECT 
        b.BookingID,
        b.BookingTime,
        b.TotalPrice,
        m.Title AS MovieTitle,
        t.Name AS TheaterName,
        s.StartTime,
        'movie' AS BookingType
      FROM Booking b
      JOIN Showtime s ON b.ShowtimeID = s.ShowtimeID
      JOIN Movie m ON s.MovieID = m.MovieID
      JOIN MovieHall h ON s.MovieHallID = h.MovieHallID
      JOIN Theater t ON h.TheaterID = t.TheaterID
      WHERE b.UserID = ?
      ORDER BY s.StartTime DESC`,
      [id]
    );

    // 2. Get all VENUE bookings
    const [venueBookings] = await pool.query(
      `SELECT
        vb.VenueBookingID AS BookingID,
        vb.EventDate AS StartTime,
        v.PricePerSlot AS TotalPrice,
        v.Name AS MovieTitle, -- Use aliases to match the movie structure
        v.Location AS TheaterName, -- Use aliases to match
        'venue' AS BookingType
      FROM VenueBooking vb
      JOIN Venue v ON vb.VenueID = v.VenueID
      WHERE vb.UserID = ?
      ORDER BY vb.EventDate DESC`,
      [id]
    );

    // 3. Combine both lists
    const allBookings = [...movieBookings, ...venueBookings];
    
    // 4. Sort the combined list by date (newest first)
    allBookings.sort((a, b) => new Date(b.StartTime) - new Date(a.StartTime));

    res.status(200).json(allBookings);

  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

export default router;