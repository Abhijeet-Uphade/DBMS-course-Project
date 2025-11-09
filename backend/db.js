import mysql from 'mysql2/promise';

// Create a connection pool
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root', // Your MySQL username
  password: '1135', // Your MySQL password
  database: 'bookingsystem', // Your database name
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Export the pool so we can use it in other files
export default pool;