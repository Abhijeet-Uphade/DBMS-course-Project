import pool from '../db.js';

// This is a simple middleware to check if a UserID belongs to an admin
export const isAdmin = async (req, res, next) => {
  try {
    // We'd normally get ID from a JWT. For now, we'll check the body.
    // This is a simplified check for your project.
    // Let's assume the frontend will send a 'userId'
    const { userId } = req.body; // or req.query

    if (!userId) {
      return res.status(401).json({ error: 'No user ID provided.' });
    }

    const [users] = await pool.query('SELECT Role FROM User WHERE UserID = ?', [userId]);

    if (users.length === 0 || users[0].Role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. Admin only.' });
    }

    // If we're here, the user is an admin.
    next(); // Continue to the next function (the route handler)

  } catch (error) {
    res.status(500).json({ error: 'Server error during auth check.' });
  }
};