const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
app.use(bodyParser.json());

const BOOKS_FILE = './books.json';
const USERS_FILE = './data/users.json';
const JWT_SECRET = 'replace_this_with_a_strong_secret';

function readJSON(path) {
  return JSON.parse(fs.readFileSync(path, 'utf8') || '[]');
}

function writeJSON(path, data) {
  fs.writeFileSync(path, JSON.stringify(data, null, 2));
}

// Public endpoints
app.get('/books', (req, res) => {
  const books = readJSON(BOOKS_FILE);
  res.json(books.map(b => ({ isbn: b.isbn, title: b.title, author: b.author })));
});

app.get('/books/isbn/:isbn', (req, res) => {
  const books = readJSON(BOOKS_FILE);
  const book = books.find(b => b.isbn === req.params.isbn);
  if (!book) return res.status(404).json({ message: 'Book not found' });
  res.json(book);
});

app.get('/books/author/:author', (req, res) => {
  const books = readJSON(BOOKS_FILE);
  const matched = books.filter(b => b.author.toLowerCase() === req.params.author.toLowerCase());
  res.json(matched);
});

app.get('/books/title/:title', (req, res) => {
  const books = readJSON(BOOKS_FILE);
  const matched = books.filter(b => b.title.toLowerCase() === req.params.title.toLowerCase());
  res.json(matched);
});

app.get('/books/:isbn/review', (req, res) => {
  const books = readJSON(BOOKS_FILE);
  const book = books.find(b => b.isbn === req.params.isbn);
  if (!book) return res.status(404).json({ message: 'Book not found' });
  res.json(book.reviews || {});
});

// Auth helpers
function loadUsers() {
  if (!fs.existsSync(USERS_FILE)) return [];
  return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8') || '[]');
}
function saveUsers(users) {
  if (!fs.existsSync('./data')) fs.mkdirSync('./data');
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

app.post('/register', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ message: 'username and password required' });
  const users = loadUsers();
  if (users.find(u => u.username === username)) return res.status(400).json({ message: 'User already exists' });
  const hashed = bcrypt.hashSync(password, 8);
  users.push({ username, password: hashed });
  saveUsers(users);
  res.json({ message: 'User registered successfully' });
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const users = loadUsers();
  const user = users.find(u => u.username === username);
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });
  if (!bcrypt.compareSync(password, user.password)) return res.status(401).json({ message: 'Invalid credentials' });
  const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '2h' });
  res.json({ message: 'Login successful', token });
});

// Middleware
function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: 'Authorization header required' });
  const parts = header.split(' ');
  if (parts.length !== 2) return res.status(401).json({ message: 'Invalid auth header' });
  const token = parts[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (e) {
    return res.status(401).json({ message: 'Invalid token' });
  }
}

app.put('/auth/review/:isbn', authMiddleware, (req, res) => {
  const { review } = req.body;
  if (!review) return res.status(400).json({ message: 'review field required' });
  const books = readJSON(BOOKS_FILE);
  const book = books.find(b => b.isbn === req.params.isbn);
  if (!book) return res.status(404).json({ message: 'Book not found' });
  book.reviews = book.reviews || {};
  book.reviews[req.user.username] = review;
  writeJSON(BOOKS_FILE, books);
  res.json({ message: 'Review added/updated successfully' });
});

app.delete('/auth/review/:isbn', authMiddleware, (req, res) => {
  const books = readJSON(BOOKS_FILE);
  const book = books.find(b => b.isbn === req.params.isbn);
  if (!book) return res.status(404).json({ message: 'Book not found' });
  if (book.reviews && book.reviews[req.user.username]) {
    delete book.reviews[req.user.username];
    writeJSON(BOOKS_FILE, books);
    return res.json({ message: 'Review deleted successfully' });
  } else {
    return res.status(404).json({ message: 'Review by user not found' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
