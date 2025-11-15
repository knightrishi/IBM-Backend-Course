const axios = require('axios');

// Task 10: async callback function
async function getAllBooks(callback) {
  try {
    const res = await axios.get('http://localhost:3000/books');
    callback(null, res.data);
  } catch (err) {
    callback(err, null);
  }
}

// Task 11: search by ISBN (Promises)
function searchByISBN(isbn) {
  return axios.get(`http://localhost:3000/books/isbn/${isbn}`)
    .then(res => res.data);
}

// Task 12: search by Author (Promises)
function searchByAuthor(author) {
  return axios.get(`http://localhost:3000/books/author/${author}`)
    .then(res => res.data);
}

// Task 13: search by Title (Promises)
function searchByTitle(title) {
  return axios.get(`http://localhost:3000/books/title/${title}`)
    .then(res => res.data);
}

// Demo usage:
if (require.main === module) {
  getAllBooks((err, data) => {
    if (err) return console.error('Error:', err.message || err);
    console.log('All books:', data);
  });

  searchByISBN('9780140449136').then(b => console.log('ISBN search:', b)).catch(e => console.error(e.message));
  searchByAuthor('Homer').then(b => console.log('Author search:', b)).catch(e => console.error(e.message));
  searchByTitle('The Odyssey').then(b => console.log('Title search:', b)).catch(e => console.error(e.message));
}

module.exports = { getAllBooks, searchByISBN, searchByAuthor, searchByTitle };
