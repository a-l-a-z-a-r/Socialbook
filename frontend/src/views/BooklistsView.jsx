import BookCover from '../components/BookCover';
import Icon from '../components/Icon';
import { Alert, Badge, Card, EmptyState, Field, Spinner } from '../components/ui';
import { formatDate } from '../lib/format';

const VISIBILITY_ICON = { public: 'globe', private: 'lock', unlisted: 'list' };

const CreateListModal = ({ form, onChange, onSubmit, onClose }) => (
  <div className="modal-scrim" onClick={onClose}>
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-list-title"
      onClick={(event) => event.stopPropagation()}
    >
      <header className="modal-header">
        <h3 id="new-list-title">New booklist</h3>
        <button className="btn btn-icon btn-ghost" type="button" onClick={onClose} aria-label="Close">
          <Icon name="x" />
        </button>
      </header>
      <form className="form" onSubmit={onSubmit}>
        <Field label="Name">
          <input
            className="input"
            name="name"
            value={form.name}
            onChange={onChange}
            placeholder="e.g. Winter reads"
            required
            autoFocus
          />
        </Field>
        <Field label="Description" hint="Optional">
          <textarea className="input" name="description" rows={3} value={form.description} onChange={onChange} />
        </Field>
        <Field label="Visibility">
          <select className="input" name="visibility" value={form.visibility} onChange={onChange}>
            <option value="public">Public: anyone can find it</option>
            <option value="unlisted">Unlisted: only people with the link</option>
            <option value="private">Private: only you</option>
          </select>
        </Field>
        <div className="modal-actions">
          <button className="btn btn-ghost" type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" type="submit">
            Create booklist
          </button>
        </div>
      </form>
    </div>
  </div>
);

const BooklistsView = ({
  booklists,
  activeBooklist,
  activeBooklistId,
  onSelect,
  items,
  itemsState,
  actionState,
  deleteState,
  canDelete,
  onDelete,
  showForm,
  setShowForm,
  form,
  onFormChange,
  onCreate,
  navigate,
}) => (
  <>
    {showForm && (
      <CreateListModal form={form} onChange={onFormChange} onSubmit={onCreate} onClose={() => setShowForm(false)} />
    )}

    <div className="split">
      <Card
        title="Collections"
        className="split-aside"
        padded={false}
        actions={
          <button className="btn btn-secondary btn-sm" type="button" onClick={() => setShowForm(true)}>
            <Icon name="plus" size={15} /> New
          </button>
        }
      >
        {booklists.length === 0 ? (
          <EmptyState
            icon="list"
            title="No booklists yet"
            action={
              <button className="btn btn-primary btn-sm" type="button" onClick={() => setShowForm(true)}>
                Create your first list
              </button>
            }
          >
            Group books by mood, genre or goal.
          </EmptyState>
        ) : (
          <ul className="list-nav">
            {booklists.map((list) => (
              <li key={list._id}>
                <button
                  className={`list-nav-item${activeBooklistId === list._id ? ' is-active' : ''}`}
                  type="button"
                  onClick={() => onSelect(list._id)}
                >
                  <Icon name={VISIBILITY_ICON[list.visibility] || 'list'} size={15} />
                  <span className="list-nav-name">{list.name}</span>
                  <span className="count">{list.totalItems ?? 0}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {deleteState.error && (
          <div className="card-pad">
            <Alert>{deleteState.error}</Alert>
          </div>
        )}
      </Card>

      <Card
        title={activeBooklist?.name || 'Select a booklist'}
        padded={false}
        actions={
          activeBooklist && (
            <>
              {activeBooklist.visibility && <Badge>{activeBooklist.visibility}</Badge>}
              {canDelete(activeBooklist) && (
                <button
                  className="btn btn-ghost btn-sm btn-danger"
                  type="button"
                  onClick={() => onDelete(activeBooklist._id)}
                  disabled={deleteState.loading}
                >
                  <Icon name="trash" size={15} /> Delete
                </button>
              )}
            </>
          )
        }
      >
        {activeBooklist?.description && <p className="card-pad card-lede">{activeBooklist.description}</p>}
        {itemsState.loading ? (
          <Spinner label="Loading books…" />
        ) : itemsState.error ? (
          <div className="card-pad">
            <Alert>{itemsState.error}</Alert>
          </div>
        ) : !activeBooklist ? (
          <EmptyState icon="list" title="Nothing selected">
            Choose a booklist to see its books.
          </EmptyState>
        ) : items.length === 0 ? (
          <EmptyState
            icon="book"
            title="This list is empty"
            action={
              <button className="btn btn-secondary btn-sm" type="button" onClick={() => navigate('/dashboard')}>
                Browse the feed
              </button>
            }
          >
            Use the + button on any book to save it here.
          </EmptyState>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Notes</th>
                  <th className="align-right">Added</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const href = `/book/${encodeURIComponent(item.bookId)}`;
                  return (
                    <tr key={item._id}>
                      <td>
                        <a
                          className="table-link"
                          href={href}
                          onClick={(event) => {
                            event.preventDefault();
                            navigate(href);
                          }}
                        >
                          <BookCover title={item.bookId} src={item.coverUrl} size="xs" />
                          {item.bookId}
                        </a>
                      </td>
                      <td className="muted">{item.notes || '—'}</td>
                      <td className="muted align-right nowrap">{formatDate(item.addedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {actionState.error && (
          <div className="card-pad">
            <Alert>{actionState.error}</Alert>
          </div>
        )}
      </Card>
    </div>
  </>
);

export default BooklistsView;
