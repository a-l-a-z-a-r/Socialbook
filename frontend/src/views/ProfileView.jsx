import Icon from '../components/Icon';
import { Alert, Avatar, Card, EmptyState, Field, Spinner } from '../components/ui';

const ProfileView = ({ username, state, booklists, isOwn, imageForm, onImageChange, onImageSave, imageState, navigate }) => {
  if (state.loading) {
    return (
      <Card>
        <Spinner label="Loading profile…" />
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

  const data = state.data || {};
  const handle = data.username || username;
  const fullName = [data.firstName, data.lastName].filter(Boolean).join(' ');
  const publicLists = booklists.filter((list) => !list.visibility || list.visibility === 'public');

  return (
    <div className="page-stack">
      <section className="card profile-hero">
        <Avatar name={handle} src={data.imageUrl} size="xl" />
        <div className="profile-hero-text">
          <h2>{fullName || handle}</h2>
          <p className="muted">
            @{handle}
            {data.email ? ` · ${data.email}` : ''}
          </p>
        </div>
        <dl className="profile-stats">
          <div>
            <dt>Booklists</dt>
            <dd>{booklists.length}</dd>
          </div>
          <div>
            <dt>Followers</dt>
            <dd>0</dd>
          </div>
          <div>
            <dt>Following</dt>
            <dd>0</dd>
          </div>
        </dl>
      </section>

      <div className={isOwn ? 'split split-wide' : ''}>
        <Card title="Public booklists" padded={false}>
          {publicLists.length === 0 ? (
            <EmptyState icon="list" title="No public booklists">
              {isOwn ? 'Lists you make public will appear here.' : 'This reader has not shared any lists yet.'}
            </EmptyState>
          ) : (
            <ul className="rows">
              {publicLists.map((list) => (
                <li key={list._id} className="row">
                  <span className="row-icon">
                    <Icon name="list" size={16} />
                  </span>
                  <span className="row-main">
                    <span className="row-title">{list.name}</span>
                    <span className="row-meta">{list.description || 'No description'}</span>
                  </span>
                  <span className="count">{list.totalItems ?? 0}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {isOwn && (
          <Card title="Profile photo">
            <div className="form">
              <Field label="Image URL" hint="Link to a square image works best.">
                <input className="input" name="profileImage" value={imageForm} onChange={onImageChange} placeholder="https://…" />
              </Field>
              <Alert>{imageState.error}</Alert>
              {imageState.success && <Alert tone="success">Profile photo updated.</Alert>}
              <div className="button-row">
                <button className="btn btn-primary" type="button" onClick={onImageSave} disabled={imageState.loading}>
                  {imageState.loading ? 'Saving…' : 'Save photo'}
                </button>
                <button className="btn btn-ghost" type="button" onClick={() => navigate('/booklists')}>
                  Manage booklists
                </button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default ProfileView;
