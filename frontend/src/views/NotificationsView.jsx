import Icon from '../components/Icon';
import { Alert, Card, EmptyState, Spinner } from '../components/ui';
import { formatDateTime, formatRelative } from '../lib/format';

const NotificationsView = ({ state, onRefresh }) => (
  <Card
    title="Inbox"
    padded={false}
    actions={
      <button className="btn btn-ghost btn-sm" type="button" onClick={onRefresh} disabled={state.loading}>
        <Icon name="refresh" size={15} /> Refresh
      </button>
    }
  >
    {state.error && (
      <div className="card-pad">
        <Alert>{state.error}</Alert>
      </div>
    )}
    {state.loading ? (
      <Spinner label="Loading notifications…" />
    ) : state.items.length === 0 ? (
      <EmptyState icon="bell" title="You're all caught up">
        New replies and booklist updates will appear here.
      </EmptyState>
    ) : (
      <ul className="rows">
        {state.items.map((item) => {
          const isBooklist = item.type === 'booklist.updated';
          return (
            <li key={item._id} className="row">
              <span className="row-icon">
                <Icon name={isBooklist ? 'list' : 'message'} size={16} />
              </span>
              <span className="row-main">
                <span className="row-title">
                  <strong>{item.actor || 'Someone'}</strong> {isBooklist ? 'updated a booklist' : 'replied to your comment'}
                </span>
                <span className="row-meta">{item.message || (isBooklist ? 'Booklist updated' : 'New reply')}</span>
              </span>
              <time className="muted small nowrap" dateTime={item.created_at} title={formatDateTime(item.created_at)}>
                {formatRelative(item.created_at)}
              </time>
            </li>
          );
        })}
      </ul>
    )}
  </Card>
);

export default NotificationsView;
