const express = require('express');
const cors = require('cors');
const db = require('./db');
const bcrypt = require('bcrypt');

const app = express();
const PORT = 5000;

app.use(cors());        // allows your frontend webpage to talk to this server
app.use(express.json()); // allows this server to understand JSON data

// This creates an API endpoint at: http://localhost:5000/api/questions
app.get('/api/questions', (req, res) => {
  const difficulty = req.query.difficulty; // reads ?difficulty=easy from the URL

  let sql = 'SELECT * FROM questions';
  let params = [];

  if (difficulty) {
    sql += ' WHERE difficulty = ?';
    params.push(difficulty);
  }

  db.query(sql, params, (err, results) => {
    if (err) {
      console.error('Error fetching questions:', err);
      res.status(500).json({ error: 'Failed to fetch questions' });
      return;
    }
    res.json(results);
  });
});

// SIGNUP route
app.post('/api/signup', (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  // Hash the password before saving it
  bcrypt.hash(password, 10, (err, hashedPassword) => {
    if (err) {
      console.error('Error hashing password:', err);
      return res.status(500).json({ error: 'Something went wrong' });
    }

    const sql = 'INSERT INTO users (name, email, password) VALUES (?, ?, ?)';
    db.query(sql, [name, email, hashedPassword], (err, result) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).json({ error: 'Email already registered' });
        }
        console.error('Error creating user:', err);
        return res.status(500).json({ error: 'Something went wrong' });
      }
      res.json({ message: 'Signup successful!', userId: result.insertId, name: name });
    });
  });
});

// LOGIN route
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const sql = 'SELECT * FROM users WHERE email = ?';
  db.query(sql, [email], (err, results) => {
    if (err) {
      console.error('Error finding user:', err);
      return res.status(500).json({ error: 'Something went wrong' });
    }

    if (results.length === 0) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const user = results[0];

    // Compare the entered password with the hashed one in the database
    bcrypt.compare(password, user.password, (err, isMatch) => {
      if (err) {
        console.error('Error comparing passwords:', err);
        return res.status(500).json({ error: 'Something went wrong' });
      }

      if (!isMatch) {
        return res.status(400).json({ error: 'Invalid email or password' });
      }

      res.json({ message: 'Login successful!', userId: user.id, name: user.name });
    });
  });
});

// SAVE SCORE route — called when a quiz finishes
app.post('/api/scores', (req, res) => {
  const { userId, userName, score, totalQuestions } = req.body;

  if (!userId || !userName || score == null || !totalQuestions) {
    return res.status(400).json({ error: 'Missing score data' });
  }

  const sql = 'INSERT INTO scores (user_id, user_name, score, total_questions) VALUES (?, ?, ?, ?)';
  db.query(sql, [userId, userName, score, totalQuestions], (err, result) => {
    if (err) {
      console.error('Error saving score:', err);
      return res.status(500).json({ error: 'Failed to save score' });
    }
    res.json({ message: 'Score saved!' });
  });
});

// LEADERBOARD route — get top 10 scores, best first
app.get('/api/leaderboard', (req, res) => {
  const sql = `
    SELECT user_name, score, total_questions, created_at
    FROM scores
    ORDER BY score DESC, created_at ASC
    LIMIT 10
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error fetching leaderboard:', err);
      return res.status(500).json({ error: 'Failed to fetch leaderboard' });
    }
    res.json(results);
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});