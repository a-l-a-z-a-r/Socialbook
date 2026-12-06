import Icon from './Icon';
import { initials } from '../lib/format';

export const Avatar = ({ name, src, size = 'md' }) => (
  <span className={`avatar avatar-${size}`} aria-hidden="true">
    {src ? <img src={src} alt="" /> : initials(name)}
  </span>
);

export const Stars = ({ value }) => {
  const rating = Number(value) || 0;
  return (
    <span className="stars" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} className={rating >= star - 0.25 ? 'on' : ''}>
          ★
        </span>
      ))}
    </span>
  );
};

export const Card = ({ title, eyebrow, actions, children, className = '', padded = true }) => (
  <section className={`card${padded ? '' : ' card-flush'} ${className}`}>
    {(title || actions) && (
      <header className="card-header">
        <div>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          {title && <h3 className="card-title">{title}</h3>}
        </div>
        {actions && <div className="card-actions">{actions}</div>}
      </header>
    )}
    {children}
  </section>
);

export const EmptyState = ({ icon = 'book', title, children, action }) => (
  <div className="empty">
    <span className="empty-icon">
      <Icon name={icon} size={22} />
    </span>
    {title && <p className="empty-title">{title}</p>}
    {children && <p className="empty-text">{children}</p>}
    {action}
  </div>
);

export const Alert = ({ tone = 'error', children }) =>
  children ? (
    <p className={`alert alert-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      {children}
    </p>
  ) : null;

export const Spinner = ({ label = 'Loading…' }) => (
  <div className="loading" role="status">
    <span className="spinner" aria-hidden="true" />
    <span>{label}</span>
  </div>
);

export const Field = ({ label, hint, children }) => (
  <label className="field">
    <span className="field-label">{label}</span>
    {children}
    {hint && <span className="field-hint">{hint}</span>}
  </label>
);

export const Badge = ({ tone = 'neutral', children }) => (
  <span className={`badge badge-${tone}`}>{children}</span>
);
