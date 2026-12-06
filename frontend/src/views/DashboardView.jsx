import BookCover from '../components/BookCover';
import Icon from '../components/Icon';
import { Alert, Avatar, Card, EmptyState, Spinner, Stars } from '../components/ui';
import { formatRelative, keyFor, statusLabel } from '../lib/format';

const ResultGroup = ({ title, items, empty, render }) => (
  <div className="result-group">
    <p className="result-group-title">
      {title}
      <span className="count">{items.length}</span>
    </p>
    {items.length === 0 ? <p className="muted small">{empty}</p> : <ul className="rows rows-compact">{items.map(render)}</ul>}
  </div>
);

const SearchResults = ({ query, state, books, booklists, users, coverFor, navigate }) => (
  <Card title={`Results for “${query}”`}>
    {state.loading ? (
      <Spinner label="Searching…" />
    ) : state.error ? (
      <Alert>{state.error}</Alert>
    ) : (
      <div className="results-grid">
        <ResultGroup
          title="Books"
          items={books}
          empty="No matching books."
          render={(book) => (
            <li key={book}>
              <button className="row row-button" type="button" onClick={() => navigate(`/book/${encodeURIComponent(book)}`)}>
                <BookCover title={book} src={coverFor(book)} size="xs" />
                <span className="row-main">
                  <span className="row-title">{book}</span>
                </span>
                <Icon name="chevron" size={16} className="row-chevron" />
              </button>
            </li>
          )}
        />
        <ResultGroup
          title="Booklists"
          items={booklists}
          empty="No public booklists found."
          render={(list) => (
            <li key={list._id}>
              <button className="row row-button" type="button" onClick={() => navigate(`/profile/${list.ownerId}`)}>
                <span className="row-icon">
                  <Icon name="list" size={16} />
                </span>
                <span className="row-main">
                  <span className="row-title">{list.name}</span>
                  <span className="row-meta">by @{list.ownerId}</span>
                </span>
                <Icon name="chevron" size={16} className="row-chevron" />
              </button>
            </li>
          )}
        />
        <ResultGroup
          title="Readers"
          items={users}
          empty="No matching readers."
          render={(user) => (
            <li key={user.id || user.username}>
              <button className="row row-button" type="button" onClick={() => navigate(`/profile/${user.username}`)}>
                <Avatar name={user.username} size="sm" />
                <span className="row-main">
                  <span className="row-title">{user.username}</span>
                  <span className="row-meta">{[user.firstName, user.lastName].filter(Boolean).join(' ') || '—'}</span>
                </span>
                <Icon name="chevron" size={16} className="row-chevron" />
              </button>
            </li>
          )}
        />
      </div>
    )}
  </Card>
);

const Shelf = ({ books, navigate }) => (
  <section className="shelf-section" aria-label="On the shelf">
    <div className="section-head">
      <h2 className="section-title">On the shelf</h2>
      <span className="muted small">Books your community is reading</span>
    </div>
    <ul className="shelf">
      {books.map((item) => (
        <li key={item.book}>
          <button className="shelf-book" type="button" onClick={() => navigate(`/book/${encodeURIComponent(item.book)}`)}>
            <BookCover title={item.book} src={item.coverUrl} size="lg" />
            <span className="shelf-title">{item.book}</span>
            {typeof item.rating === 'number' && (
              <span className="shelf-rating">
                ★ {item.rating.toFixed(1)}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  </section>
);

const FeedItem = ({ item, expanded, onToggle, navigate, renderPicker }) => {
  const bookUrl = item.book ? `/book/${encodeURIComponent(item.book)}` : '';
  const isRecommendation = item.status === 'recommended';
  const goToBook = (event) => {
    event.preventDefault();
    if (bookUrl) navigate(bookUrl);
  };

  return (
    <li className="feed-item">
      <a className="feed-cover" href={bookUrl || undefined} onClick={goToBook} tabIndex={-1} aria-hidden="true">
        <BookCover title={item.book} src={item.coverUrl} size="md" />
      </a>
      <div className="feed-body">
        <div className="feed-meta">
          {isRecommendation ? (
            <span className="feed-actor">
              <Icon name="sparkle" size={14} /> Recommended for you
            </span>
          ) : (
            <span className="feed-actor">
              <Avatar name={item.user} size="xs" />
              <strong>{item.user || 'A reader'}</strong>
              <span className="muted">{(statusLabel(item.status) || 'reviewed').toLowerCase()}</span>
            </span>
          )}
          {item.created_at && !isRecommendation && <span className="muted small">{formatRelative(item.created_at)}</span>}
        </div>
        <h3 className="feed-title">
          {bookUrl ? (
            <a href={bookUrl} onClick={goToBook}>
              {item.book}
            </a>
          ) : (
            item.book
          )}
        </h3>
        {typeof item.rating === 'number' && (
          <div className="feed-rating">
            <Stars value={item.rating} />
            <span className="muted small">{item.rating.toFixed(1)}</span>
          </div>
        )}
        {item.review && <p className={`feed-review${expanded ? '' : ' clamp'}`}>{item.review}</p>}
        <div className="feed-actions">
          {item.review && item.review.length > 180 && (
            <button className="btn btn-ghost btn-sm" type="button" onClick={onToggle} aria-expanded={expanded}>
              {expanded ? 'Show less' : 'Read more'}
            </button>
          )}
          {bookUrl && (
            <button className="btn btn-ghost btn-sm" type="button" onClick={goToBook}>
              <Icon name="message" size={15} /> Discuss
            </button>
          )}
          <span className="spacer" />
          {item.book && renderPicker(item.book)}
        </div>
      </div>
    </li>
  );
};

const DashboardView = ({
  navigate,
  booklists,
  profile,
  feed,
  filteredFeed,
  feedSource,
  authError,
  query,
  searchState,
  searchResults,
  expandedItems,
  onToggleItem,
  onRefresh,
  renderPicker,
}) => {
  const isRecommendations = feedSource === 'recommendations';
  const savedCount = booklists.reduce((total, list) => total + (list.totalItems || 0), 0);
  const reviewCount = feed.filter((item) => item.status !== 'recommended').length;

  const shelfBooks = [];
  const seen = new Set();
  for (const item of feed) {
    if (!item.book || seen.has(item.book)) continue;
    seen.add(item.book);
    shelfBooks.push(item);
    if (shelfBooks.length === 8) break;
  }
  const coverFor = (title) => feed.find((item) => item.book === title && item.coverUrl)?.coverUrl;

  return (
    <div className="page-stack">
      <div className="stat-grid">
        <button className="stat" type="button" onClick={() => navigate('/booklists')}>
          <span className="stat-label">Booklists</span>
          <span className="stat-value">{booklists.length}</span>
          <Icon name="list" className="stat-icon" />
        </button>
        <button className="stat" type="button" onClick={() => navigate('/booklists')}>
          <span className="stat-label">Saved books</span>
          <span className="stat-value">{savedCount}</span>
          <Icon name="book" className="stat-icon" />
        </button>
        <button className="stat" type="button" onClick={() => navigate(`/profile/${profile?.username || ''}`)}>
          <span className="stat-label">Reviews in feed</span>
          <span className="stat-value">{reviewCount}</span>
          <Icon name="message" className="stat-icon" />
        </button>
      </div>

      {query && (
        <SearchResults
          query={query}
          state={searchState}
          books={searchResults.books}
          booklists={searchResults.booklists}
          users={searchResults.users}
          coverFor={coverFor}
          navigate={navigate}
        />
      )}

      {!query && shelfBooks.length > 0 && <Shelf books={shelfBooks} navigate={navigate} />}

      <Card
        title={isRecommendations ? 'Recommended for you' : 'Latest activity'}
        padded={false}
        actions={
          <button className="btn btn-ghost btn-sm" type="button" onClick={onRefresh}>
            <Icon name="refresh" size={15} /> Refresh
          </button>
        }
      >
        {authError && (
          <div className="card-pad">
            <Alert>{authError}</Alert>
          </div>
        )}
        {feed.length === 0 ? (
          <EmptyState icon="book" title="Your feed is quiet">
            Reviews from readers you follow will show up here.
          </EmptyState>
        ) : filteredFeed.length === 0 ? (
          <EmptyState icon="search" title="No matches">
            Nothing in your feed matches that search.
          </EmptyState>
        ) : (
          <ul className="feed">
            {filteredFeed.map((item) => {
              const itemKey = keyFor(item);
              return (
                <FeedItem
                  key={itemKey}
                  item={item}
                  expanded={expandedItems.has(itemKey)}
                  onToggle={() => onToggleItem(itemKey)}
                  navigate={navigate}
                  renderPicker={renderPicker}
                />
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
};

export default DashboardView;
