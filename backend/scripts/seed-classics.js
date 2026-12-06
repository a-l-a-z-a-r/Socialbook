/* Seed MongoDB with a curated shelf of philosophy and existentialist classics
 * (Kierkegaard and kindred authors), each with a real Open Library cover.
 *
 * Usage:
 *   MONGODB_URI="mongodb://localhost:27017/socialbook" node scripts/seed-classics.js
 *
 * - Cover IDs are resolved at run time through the Open Library Search API,
 *   so no ISBNs are hard-coded. Books without a cover are skipped.
 * - Idempotent: a book already seeded by this script is not inserted again.
 */

const { MongoClient } = require('mongodb');
const https = require('https');

const SEED_USER = 'Socialbook';

const CLASSICS = [
  { title: 'Fear and Trembling', author: 'Søren Kierkegaard', genre: 'Philosophy', rating: 4.6,
    review: 'Abraham, faith and the teleological suspension of the ethical. Short, unsettling and endlessly re-readable.' },
  { title: 'Either/Or', author: 'Søren Kierkegaard', genre: 'Philosophy', rating: 4.4,
    review: 'The aesthetic life against the ethical one, argued through letters, diaries and the Seducer’s Diary.' },
  { title: 'The Sickness Unto Death', author: 'Søren Kierkegaard', genre: 'Philosophy', rating: 4.5,
    review: 'Despair as the sickness of the self, and what it would mean to be cured of it.' },
  { title: 'The Concept of Anxiety', author: 'Søren Kierkegaard', genre: 'Philosophy', rating: 4.2,
    review: 'Anxiety as the dizziness of freedom. The foundation for much of twentieth-century existentialism.' },
  { title: 'Repetition', author: 'Søren Kierkegaard', genre: 'Philosophy', rating: 4.1,
    review: 'A strange, playful novella about whether anything in life can truly be lived twice.' },
  { title: 'Notes from Underground', author: 'Fyodor Dostoevsky', genre: 'Classics', rating: 4.5,
    review: 'The spiteful underground man rails against reason itself. The first existentialist novel.' },
  { title: 'The Brothers Karamazov', author: 'Fyodor Dostoevsky', genre: 'Classics', rating: 4.8,
    review: 'Faith, doubt and freedom fought out inside one family. The Grand Inquisitor alone is worth it.' },
  { title: 'The Stranger', author: 'Albert Camus', genre: 'Fiction', rating: 4.3,
    review: 'Meursault’s flat, sunlit indifference is the absurd made into a novel.' },
  { title: 'The Myth of Sisyphus', author: 'Albert Camus', genre: 'Philosophy', rating: 4.4,
    review: 'One must imagine Sisyphus happy. Camus’s answer to the only serious philosophical question.' },
  { title: 'Nausea', author: 'Jean-Paul Sartre', genre: 'Fiction', rating: 4.0,
    review: 'Roquentin’s growing horror at the sheer thereness of things. Existence precedes essence, in diary form.' },
  { title: 'Thus Spoke Zarathustra', author: 'Friedrich Nietzsche', genre: 'Philosophy', rating: 4.3,
    review: 'Prophetic, poetic and provocative: the eternal return and the Übermensch.' },
  { title: 'The Trial', author: 'Franz Kafka', genre: 'Fiction', rating: 4.2,
    review: 'Josef K. is arrested for a crime no one will name. Bureaucracy as nightmare.' },
  { title: 'The Metamorphosis', author: 'Franz Kafka', genre: 'Fiction', rating: 4.3,
    review: 'Gregor Samsa wakes up as an insect, and his family’s reaction is the real horror.' },
  { title: 'Meditations', author: 'Marcus Aurelius', genre: 'Philosophy', rating: 4.6,
    review: 'An emperor’s private notes on duty, impermanence and keeping your mind your own.' },
];

const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/socialbook';

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { headers: { 'User-Agent': 'socialbook-seed/1.0' } }, (res) => {
        if (res.statusCode && res.statusCode >= 400) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        const chunks = [];
        res.on('data', (d) => chunks.push(d));
        res.on('end', () => {
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
          } catch (err) {
            reject(err);
          }
        });
      })
      .on('error', reject);
  });
}

async function findCover({ title, author }) {
  const params = new URLSearchParams({ title, author, limit: '5', fields: 'title,cover_i' });
  const data = await fetchJson(`https://openlibrary.org/search.json?${params}`);
  const doc = (data.docs || []).find((entry) => entry.cover_i);
  return doc ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : null;
}

async function seed() {
  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db();
  const reviews = db.collection('reviews');

  let inserted = 0;
  for (const book of CLASSICS) {
    const exists = await reviews.findOne({ book: book.title, user: SEED_USER });
    if (exists) {
      console.log(`skip   ${book.title} (already seeded)`);
      continue;
    }

    let coverUrl = null;
    try {
      coverUrl = await findCover(book);
    } catch (err) {
      console.warn(`warn   ${book.title}: cover lookup failed (${err.message})`);
    }
    if (!coverUrl) {
      console.warn(`skip   ${book.title} (no cover found)`);
      continue;
    }

    await reviews.insertOne({
      user: SEED_USER,
      book: book.title,
      rating: book.rating,
      review: `${book.review} (${book.author})`,
      genre: book.genre,
      status: 'finished',
      created_at: new Date().toISOString(),
      coverUrl,
    });
    inserted += 1;
    console.log(`added  ${book.title} by ${book.author}`);
  }

  console.log(`Inserted ${inserted} classics into ${db.databaseName}.reviews`);
  await client.close();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
