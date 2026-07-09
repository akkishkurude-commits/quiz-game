const mysql = require('mysql2');

// Create a connection to your MySQL database
const connection = mysql.createConnection({
  host: 'localhost',     // your database is on your own computer
  user: 'root',          // default XAMPP MySQL username
  password: '',          // default XAMPP MySQL password is empty
  database: 'quiz_db'    // the database name you created in phpMyAdmin
});

connection.connect((err) => {
  if (err) {
    console.error('Failed to connect to database:', err);
    return;
  }
  console.log('Connected to MySQL database successfully!');
});

module.exports = connection;