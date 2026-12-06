import Icon from '../components/Icon';
import { Alert, Avatar, Card, EmptyState, Spinner } from '../components/ui';

const FriendsView = ({ state, form, onChange, onAdd, friendBooklists, onLoadBooklists, navigate }) => (
  <div className="page-stack">
    <Card title="Add a friend">
      <form className="inline-form inline-form-lg" onSubmit={onAdd}>
        <div className="input-icon">
          <Icon name="user" size={16} />
          <input
            className="input"
            name="friend"
            placeholder="Enter a username"
            value={form.username}
            onChange={onChange}
            aria-label="Friend username"
            required
          />
        </div>
        <button className="btn btn-primary" type="submit">
          <Icon name="plus" size={16} /> Add friend
        </button>
      </form>
      <Alert>{state.error}</Alert>
    </Card>

    <Card title={`Friends${state.friends.length ? ` · ${state.friends.length}` : ''}`} padded={false}>
      {state.loading ? (
        <Spinner label="Loading friends…" />
      ) : state.friends.length === 0 ? (
        <EmptyState icon="users" title="No friends yet">
          Add readers by username to follow their booklists.
        </EmptyState>
      ) : (
        <ul className="rows">
          {state.friends.map((friend) => {
            const lists = friendBooklists[friend.friendId];
            return (
              <li key={friend.friendId || friend._id} className="row row-stack">
                <div className="row-line">
                  <Avatar name={friend.friendId} />
                  <span className="row-main">
                    <span className="row-title">{friend.friendId}</span>
                    <span className="row-meta">@{friend.friendId}</span>
                  </span>
                  <div className="button-row">
                    <button
                      className="btn btn-ghost btn-sm"
                      type="button"
                      onClick={() => onLoadBooklists(friend.friendId)}
                    >
                      <Icon name="list" size={15} /> <span className="hide-sm">Booklists</span>
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      type="button"
                      onClick={() => navigate(`/profile/${friend.friendId}`)}
                    >
                      Profile
                    </button>
                  </div>
                </div>
                {Array.isArray(lists) && (
                  <div className="row-extra">
                    {lists.length === 0 ? (
                      <p className="muted small">No public booklists.</p>
                    ) : (
                      <div className="chip-row">
                        {lists.map((list) => (
                          <span key={list._id} className="chip" title={list.description || undefined}>
                            <Icon name="list" size={12} /> {list.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  </div>
);

export default FriendsView;
