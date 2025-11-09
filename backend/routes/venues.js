import express from 'express';
import pool from '../db.js';

const router = express.Router();

// === GET All Venues ===
// (This one you already have)
router.get('/', async (req, res) => {
  try {
    const [venues] = await pool.query('SELECT * FROM Venue');
    res.status(200).json(venues);
  } catch (error) {
    console.error('Error fetching venues:', error);
    res.status(500).json({ error: 'Server error while fetching venues.' });
  }
});

// === NEW: GET a Single Venue by ID ===
// Handles requests like /api/venues/1
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [venues] = await pool.query('SELECT * FROM Venue WHERE VenueID = ?', [id]);

    if (venues.length === 0) {
      return res.status(404).json({ error: 'Venue not found.' });
    }
    res.status(200).json(venues[0]); // Send the single venue object
  } catch (error) {
    console.error('Error fetching venue:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

// === NEW: GET Booked Dates for a Venue ===
// Handles requests like /api/venues/1/booked-dates
router.get('/:id/booked-dates', async (req, res) => {
  try {
    const { id } = req.params;
    
    // We only need the dates, not all the booking info
    const [dates] = await pool.query(
      'SELECT EventDate FROM VenueBooking WHERE VenueID = ? AND EventDate >= CURDATE()',
      [id]
    );

    // Send an array of date strings (e.g., ["2025-11-20", "2025-11-22"])
    const bookedDates = dates.map(d => d.EventDate.toISOString().split('T')[0]);
    
    res.status(200).json(bookedDates);
  } catch (error) {
    console.error('Error fetching booked dates:', error);
    res.status(500).json({ error: 'Server error.' });
  }
});

export default router;