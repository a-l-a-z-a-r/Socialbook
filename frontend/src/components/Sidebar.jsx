import Icon from './Icon';
import { Avatar } from './ui';

const NavItem = ({ icon, label, active, onClick, disabled, badge }) => (
  <button
    className={`nav-item${active ? ' is-active' : ''}`}
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-current={active ? 'page' : undefined}
  >
    <Icon name={icon} size={18} />
    <span>{label}</span>
    {badge ? <span className="nav-badge">{badge}</span> : null}
  </button>
);

export const Brand = () => (
  <div className="brand">
    <span className="brand-mark" aria-hidden="true">
      <Icon name="book" size={16} />
    </span>
    <span className="brand-name">Socialbook</span>
  </div>
);

const Sidebar = ({ open, onClose, items, profile, displayName, onLogout }) => (
  <>
    <div className={`sidebar-scrim${open ? ' is-open' : ''}`} onClick={onClose} aria-hidden="true" />
    <aside className={`sidebar${open ? ' is-open' : ''}`} aria-label="Main navigation">
      <div className="sidebar-top">
        <Brand />
        <button className="btn btn-icon btn-ghost sidebar-close" type="button" onClick={onClose} aria-label="Close menu">
          <Icon name="x" />
        </button>
      </div>

      {items.map((group) => (
        <nav key={group.title} className="nav-group">
          {group.title && <p className="nav-group-title">{group.title}</p>}
          {group.items.map((item) => (
            <NavItem key={item.label} {...item} />
          ))}
        </nav>
      ))}

      <div className="sidebar-user">
        <Avatar name={profile?.username || displayName} />
        <div className="sidebar-user-text">
          <p className="sidebar-user-name">{displayName}</p>
          <p className="sidebar-user-meta">{profile?.email || `@${profile?.username || 'reader'}`}</p>
        </div>
        <button className="btn btn-icon btn-ghost" type="button" onClick={onLogout} aria-label="Sign out" title="Sign out">
          <Icon name="logout" size={17} />
        </button>
      </div>
    </aside>
  </>
);

export default Sidebar;
