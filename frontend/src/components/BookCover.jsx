import { useEffect, useState } from 'react';

// Resolves a cover image for a book:
//   1. the coverUrl stored in our database (reviews / booklist items)
//   2. an Open Library lookup by title (+ author), cached per session
//   3. a typographic cover rendered in CSS, so a book never looks broken
const CACHE_KEY = 'socialbook.covers';
const memoryCache = (() => {
  try {
    return new Map(Object.entries(JSON.parse(sessionStorage.getItem(CACHE_KEY) || '{}')));
  } catch {
    return new Map();
  }
})();
const inflight = new Map();

const persist = () => {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(memoryCache)));
  } catch {
    // storage full or unavailable: the in-memory cache still works
  }
};

const lookupCover = (title, author) => {
  const key = `${title}|${author || ''}`.toLowerCase();
  if (memoryCache.has(key)) return Promise.resolve(memoryCache.get(key));
  if (inflight.has(key)) return inflight.get(key);

  const params = new URLSearchParams({ title, limit: '1', fields: 'cover_i' });
  if (author) params.set('author', author);
  const request = fetch(`https://openlibrary.org/search.json?${params}`)
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      const id = data?.docs?.[0]?.cover_i;
      const url = id ? `https://covers.openlibrary.org/b/id/${id}-M.jpg` : '';
      memoryCache.set(key, url);
      persist();
      return url;
    })
    .catch(() => '')
    .finally(() => inflight.delete(key));
  inflight.set(key, request);
  return request;
};

// Deterministic tone per title so typographic covers vary but stay on-palette.
const toneFor = (title = '') => {
  let hash = 0;
  for (let i = 0; i < title.length; i += 1) hash = (hash * 31 + title.charCodeAt(i)) % 997;
  return hash % 5;
};

const BookCover = ({ title, author, src, size = 'md', className = '', lookup = true }) => {
  const [url, setUrl] = useState(src || '');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    if (src) {
      setUrl(src);
      return undefined;
    }
    setUrl('');
    if (!lookup || !title) return undefined;
    let active = true;
    lookupCover(title, author).then((found) => active && setUrl(found));
    return () => {
      active = false;
    };
  }, [src, title, author, lookup]);

  const showImage = url && !failed;

  return (
    <span className={`cover cover-${size} ${className}`} data-tone={toneFor(title)}>
      {showImage ? (
        <img
          src={url}
          alt=""
          loading="lazy"
          onError={() => {
            if (src && url === src && lookup && title) {
              // Stored URL is dead: fall back to a lookup.
              lookupCover(title, author).then((found) => (found && found !== src ? setUrl(found) : setFailed(true)));
            } else {
              setFailed(true);
            }
          }}
        />
      ) : (
        <span className="cover-type" aria-hidden="true">
          <span className="cover-type-title">{title}</span>
          {author && <span className="cover-type-author">{author}</span>}
        </span>
      )}
    </span>
  );
};

export default BookCover;
