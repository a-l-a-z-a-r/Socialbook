import { useState } from 'react';
import BookCover from '../components/BookCover';
import Icon from '../components/Icon';
import { Brand } from '../components/Sidebar';
import { Alert, Field } from '../components/ui';

const FEATURES = [
  { icon: 'list', title: 'Curate booklists', text: 'Organise reads into public, private or unlisted collections.' },
  { icon: 'message', title: 'Review and discuss', text: 'Rate books and reply to readers in threaded comments.' },
  { icon: 'users', title: 'Follow friends', text: 'See what the people you trust are reading next.' },
];

const SHELF = [
  { title: 'Fear and Trembling', author: 'Søren Kierkegaard' },
  { title: 'Either/Or', author: 'Søren Kierkegaard' },
  { title: 'The Sickness Unto Death', author: 'Søren Kierkegaard' },
  { title: 'Notes from Underground', author: 'Fyodor Dostoevsky' },
  { title: 'The Stranger', author: 'Albert Camus' },
  { title: 'The Trial', author: 'Franz Kafka' },
];

const PasswordInput = ({ autoComplete, ...props }) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className="input-affix">
      <input className="input" type={visible ? 'text' : 'password'} autoComplete={autoComplete} {...props} />
      <button
        className="input-affix-btn"
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </div>
  );
};

const SignInForm = ({ form, state, onChange, onSubmit, onSwitch, authError }) => (
  <>
    <div className="auth-heading">
      <h1>Sign in</h1>
      <p className="muted">Welcome back. Enter your details to open your feed.</p>
    </div>
    <Alert>{state.error || authError}</Alert>
    <form className="form" onSubmit={onSubmit}>
      <Field label="Username">
        <input
          className="input"
          name="username"
          value={form.username}
          onChange={onChange}
          autoComplete="username"
          autoFocus
          required
        />
      </Field>
      <Field label="Password">
        <PasswordInput name="password" value={form.password} onChange={onChange} autoComplete="current-password" required />
      </Field>
      <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={state.loading}>
        {state.loading ? (
          <>
            <span className="spinner spinner-sm" aria-hidden="true" /> Signing in…
          </>
        ) : (
          <>
            Sign in <Icon name="chevron" size={16} />
          </>
        )}
      </button>
    </form>
    <p className="auth-switch">
      New to Socialbook?{' '}
      <button className="link" type="button" onClick={onSwitch}>
        Create an account
      </button>
    </p>
  </>
);

const SignUpForm = ({ form, state, onChange, onSubmit, onSwitch }) => (
  <>
    <div className="auth-heading">
      <h1>Create your account</h1>
      <p className="muted">It takes less than a minute.</p>
    </div>
    <Alert>{state.error}</Alert>
    <form className="form" onSubmit={onSubmit}>
      <div className="form-row">
        <Field label="First name">
          <input className="input" name="firstName" value={form.firstName} onChange={onChange} autoComplete="given-name" required />
        </Field>
        <Field label="Last name">
          <input className="input" name="lastName" value={form.lastName} onChange={onChange} autoComplete="family-name" required />
        </Field>
      </div>
      <div className="form-row">
        <Field label="Username">
          <input className="input" name="username" value={form.username} onChange={onChange} autoComplete="username" required />
        </Field>
        <Field label="Age">
          <input className="input" name="age" type="number" min="13" value={form.age} onChange={onChange} required />
        </Field>
      </div>
      <Field label="Email">
        <input className="input" name="email" type="email" value={form.email} onChange={onChange} autoComplete="email" required />
      </Field>
      <Field label="Password">
        <PasswordInput name="password" value={form.password} onChange={onChange} autoComplete="new-password" required />
      </Field>
      <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={state.loading}>
        {state.loading ? 'Creating account…' : 'Create account'}
      </button>
    </form>
    <p className="auth-switch">
      Already have an account?{' '}
      <button className="link" type="button" onClick={onSwitch}>
        Sign in
      </button>
    </p>
  </>
);

const AuthScreen = ({ view, notice, onDismissNotice, onViewChange, ...props }) => (
  <div className="auth">
    <aside className="auth-aside">
      <Brand />
      <div className="auth-pitch">
        <p className="eyebrow">A social library</p>
        <h2>Where readers share what they love.</h2>
        <p>Track what you read, build booklists, and find your next favourite book through people you trust.</p>
        <ul className="auth-shelf" aria-label="Featured books">
          {SHELF.map((book) => (
            <li key={book.title} title={`${book.title}, ${book.author}`}>
              <BookCover title={book.title} author={book.author} size="lg" />
            </li>
          ))}
        </ul>
        <ul className="feature-list">
          {FEATURES.map((feature) => (
            <li key={feature.title}>
              <span className="feature-icon">
                <Icon name={feature.icon} size={17} />
              </span>
              <div>
                <p className="feature-title">{feature.title}</p>
                <p className="feature-text">{feature.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <p className="auth-foot">© {new Date().getFullYear()} Socialbook</p>
    </aside>

    <main className="auth-main">
      <div className="auth-card">
        <div className="auth-mobile-brand">
          <Brand />
        </div>
        {notice && (
          <div className={`toast toast-${notice.tone}`} role="status" aria-live="polite">
            <Icon name={notice.tone === 'success' ? 'check' : 'x'} size={16} />
            <p>{notice.message}</p>
            <button className="btn btn-icon btn-ghost btn-sm" type="button" onClick={onDismissNotice} aria-label="Dismiss">
              <Icon name="x" size={14} />
            </button>
          </div>
        )}
        {view === 'signup' ? (
          <SignUpForm
            form={props.signupForm}
            state={props.signupState}
            onChange={props.onSignupChange}
            onSubmit={props.onSignupSubmit}
            onSwitch={() => onViewChange('signin')}
          />
        ) : (
          <SignInForm
            form={props.loginForm}
            state={props.loginState}
            onChange={props.onLoginChange}
            onSubmit={props.onLoginSubmit}
            onSwitch={() => onViewChange('signup')}
            authError={props.authError}
          />
        )}
      </div>
    </main>
  </div>
);

export default AuthScreen;
