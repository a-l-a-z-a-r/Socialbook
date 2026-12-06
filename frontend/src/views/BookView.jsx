import BookCover from '../components/BookCover';
import Icon from '../components/Icon';
import { Alert, Avatar, Card, EmptyState, Field, Spinner, Stars } from '../components/ui';
import { formatRelative } from '../lib/format';

const Comment = ({ comment, children }) => (
  <li className="comment">
    <Avatar name={comment.user} size="xs" />
    <div className="comment-body">
      <p className="comment-head">
        <strong>{comment.user}</strong>
        <span className="muted small">{formatRelative(comment.created_at)}</span>
      </p>
      <p>{comment.message}</p>
      {children}
    </div>
  </li>
);

const InlineForm = ({ value, onChange, onSubmit, placeholder, label, disabled, primary }) => (
  <form
    className="inline-form"
    onSubmit={(event) => {
      event.preventDefault();
      onSubmit();
    }}
  >
    <input
      className="input input-sm"
      type="text"
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={placeholder}
    />
    <button className={`btn btn-sm ${primary ? 'btn-secondary' : 'btn-ghost'}`} type="submit" disabled={disabled || !value.trim()}>
      {label}
    </button>
  </form>
);

const BookView = ({
  title,
  state,
  form,
  formState,
  onFormChange,
  onRate,
  onSubmit,
  onMarkRead,
  picker,
  commentDrafts,
  onCommentDraft,
  onComment,
  commentState,
  replyDrafts,
  onReplyDraft,
  onReply,
  replyState,
}) => {
  if (state.loading) {
    return (
      <Card>
        <Spinner label="Loading book…" />
      </Card>
    );
  }
  if (state.error) {
    return (
      <Card>
        <Alert>{state.error}</Alert>
      </Card>
    );
  }

  const reviews = Array.isArray(state.data?.reviews) ? state.data.reviews : [];
  const coverUrl = reviews.find((review) => review.coverUrl)?.coverUrl;
  const rated = reviews.filter((review) => typeof review.rating === 'number');
  const average = rated.length ? rated.reduce((sum, review) => sum + review.rating, 0) / rated.length : null;
  const genres = Array.from(new Set(reviews.map((review) => review.genre).filter(Boolean)));

  return (
    <div className="page-stack">
      <section className="card book-hero">
        <BookCover title={title} src={coverUrl} size="xl" className="book-hero-cover" />
        <div className="book-hero-body">
          <h2 className="book-hero-title">{title}</h2>
          <div className="book-hero-meta">
            {average !== null ? (
              <>
                <Stars value={average} />
                <strong>{average.toFixed(1)}</strong>
                <span className="muted">
                  {rated.length} rating{rated.length === 1 ? '' : 's'}
                </span>
              </>
            ) : (
              <span className="muted">No ratings yet</span>
            )}
          </div>
          {genres.length > 0 && (
            <div className="chip-row">
              {genres.map((genre) => (
                <span key={genre} className="chip">
                  {genre}
                </span>
              ))}
            </div>
          )}
          <div className="button-row">
            <button className="btn btn-secondary" type="button" onClick={onMarkRead}>
              <Icon name="check" size={16} /> Mark as finished
            </button>
            {picker}
          </div>
        </div>
      </section>

      <div className="split split-wide">
        <Card title={`Reviews · ${reviews.length}`} padded={false}>
          {reviews.length === 0 ? (
            <EmptyState icon="message" title="No reviews yet">
              Share your take and start the conversation.
            </EmptyState>
          ) : (
            <ul className="reviews">
              {reviews.map((review) => {
                const reviewId = review.id || review._id;
                const comments = Array.isArray(review.comments) ? review.comments : [];
                return (
                  <li key={reviewId} className="review">
                    <header className="review-header">
                      <Avatar name={review.user} size="sm" />
                      <div>
                        <p className="review-author">{review.user}</p>
                        <p className="muted small">{formatRelative(review.created_at)}</p>
                      </div>
                      <span className="spacer" />
                      {typeof review.rating === 'number' && <Stars value={review.rating} />}
                    </header>
                    {review.review && <p className="review-text">{review.review}</p>}
                    <div className="thread">
                      {comments.length > 0 && (
                        <ul className="comments">
                          {comments.map((comment) => (
                            <Comment key={comment.id} comment={comment}>
                              {Array.isArray(comment.replies) && comment.replies.length > 0 && (
                                <ul className="comments replies">
                                  {comment.replies.map((reply) => (
                                    <Comment key={reply.id} comment={reply} />
                                  ))}
                                </ul>
                              )}
                              <InlineForm
                                value={replyDrafts[comment.id] || ''}
                                onChange={(value) => onReplyDraft(comment.id, value)}
                                onSubmit={() => onReply(reviewId, comment.id)}
                                placeholder="Write a reply…"
                                label="Reply"
                                disabled={replyState.loading}
                              />
                            </Comment>
                          ))}
                        </ul>
                      )}
                      <InlineForm
                        value={commentDrafts[reviewId] || ''}
                        onChange={(value) => onCommentDraft(reviewId, value)}
                        onSubmit={() => onComment(reviewId)}
                        placeholder="Add a comment…"
                        label="Comment"
                        disabled={commentState.loading}
                        primary
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {(commentState.error || replyState.error) && (
            <div className="card-pad">
              <Alert>{commentState.error}</Alert>
              <Alert>{replyState.error}</Alert>
            </div>
          )}
        </Card>

        <Card title="Write a review" className="sticky-card">
          <form className="form" onSubmit={onSubmit}>
            <div className="field">
              <span className="field-label">Rating</span>
              <div className="star-input" role="radiogroup" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={Number(form.rating) === value}
                    className={Number(form.rating) >= value ? 'on' : ''}
                    onClick={() => onRate(value)}
                    aria-label={`${value} star${value > 1 ? 's' : ''}`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>
            <Field label="Review">
              <textarea
                className="input"
                name="review"
                rows={4}
                value={form.review}
                onChange={onFormChange}
                placeholder="What did you think?"
                required
              />
            </Field>
            <div className="form-row">
              <Field label="Genre">
                <input className="input" name="genre" value={form.genre} onChange={onFormChange} placeholder="e.g. Fantasy" required />
              </Field>
              <Field label="Status">
                <select className="input" name="status" value={form.status} onChange={onFormChange}>
                  <option value="review">Reviewed</option>
                  <option value="finished">Finished</option>
                  <option value="currently_reading">Currently reading</option>
                  <option value="want_to_read">Want to read</option>
                </select>
              </Field>
            </div>
            <Field label="Cover image URL" hint="Optional">
              <input className="input" name="coverUrl" value={form.coverUrl} onChange={onFormChange} placeholder="https://…" />
            </Field>
            <Alert>{formState.error}</Alert>
            {formState.success && <Alert tone="success">Your review was posted.</Alert>}
            <button className="btn btn-primary btn-block" type="submit" disabled={formState.loading}>
              {formState.loading ? 'Posting…' : 'Post review'}
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default BookView;
