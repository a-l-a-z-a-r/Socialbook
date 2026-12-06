import { useCallback, useEffect, useRef, useState } from 'react';
import BooklistPicker from './components/BooklistPicker';
import Icon from './components/Icon';
import Sidebar from './components/Sidebar';
import { ADMIN_ROLES, apiUrl, authFetch } from './lib/api';
import * as auth from './lib/session';
import AdminView from './views/AdminView';
import AuthScreen from './views/AuthScreen';
import BooklistsView from './views/BooklistsView';
import BookView from './views/BookView';
import DashboardView from './views/DashboardView';
import FriendsView from './views/FriendsView';
import NotificationsView from './views/NotificationsView';
import ProfileView from './views/ProfileView';

const DASHBOARD_PATH = '/dashboard';
const BOOKLISTS_PATH = '/booklists';
const NOTICE_TIMEOUT_MS = 5000;
const SESSION_CHECK_MS = 30_000;

const EMPTY_SIGNUP = { username: '', email: '', password: '', firstName: '', lastName: '', age: '' };
const EMPTY_REVIEW = { rating: '', review: '', genre: '', status: 'review', coverUrl: '' };

const App = () => {
  const [session, setSession] = useState(() => auth.loadSession());
  const sessionRef = useRef(session);
  const [profile, setProfile] = useState(() => auth.profileFromToken(session?.accessToken));
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState(null);
  const [authView, setAuthView] = useState('signin');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [path, setPath] = useState(window.location.pathname);

  const [feed, setFeed] = useState([]);
  const [feedSource, setFeedSource] = useState('feed');
  const [loginState, setLoginState] = useState({ loading: false, error: '' });
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [signupState, setSignupState] = useState({ loading: false, error: '', success: false });
  const [signupForm, setSignupForm] = useState(EMPTY_SIGNUP);
  const [profileState, setProfileState] = useState({ loading: false, error: '', data: null });
  const [booklists, setBooklists] = useState([]);
  const [activeBooklistId, setActiveBooklistId] = useState('');
  const [booklistItems, setBooklistItems] = useState([]);
  const [booklistItemsState, setBooklistItemsState] = useState({ loading: false, error: '' });
  const [booklistActionState, setBooklistActionState] = useState({ loading: false, error: '' });
  const [booklistDeleteState, setBooklistDeleteState] = useState({ loading: false, error: '' });
  const [showBooklistForm, setShowBooklistForm] = useState(false);
  const [booklistPicker, setBooklistPicker] = useState({ openFor: '', selectedId: '' });
  const [booklistForm, setBooklistForm] = useState({ name: '', description: '', visibility: 'public' });
  const [profileImageForm, setProfileImageForm] = useState('');
  const [profileImageState, setProfileImageState] = useState({ loading: false, error: '', success: false });
  const [searchResults, setSearchResults] = useState({ booklists: [], users: [] });
  const [searchState, setSearchState] = useState({ loading: false, error: '' });
  const [bookState, setBookState] = useState({ loading: false, error: '', data: null });
  const [bookReviewForm, setBookReviewForm] = useState(EMPTY_REVIEW);
  const [bookReviewState, setBookReviewState] = useState({ loading: false, error: '', success: false });
  const [friendsState, setFriendsState] = useState({ loading: false, error: '', friends: [] });
  const [friendForm, setFriendForm] = useState({ username: '' });
  const [friendBooklists, setFriendBooklists] = useState({});
  const [notificationsState, setNotificationsState] = useState({ loading: false, error: '', items: [] });
  const [commentDrafts, setCommentDrafts] = useState({});
  const [commentState, setCommentState] = useState({ loading: false, error: '' });
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyState, setReplyState] = useState({ loading: false, error: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedItems, setExpandedItems] = useState(() => new Set());

  const isAuthenticated = Boolean(session);
  const username = profile?.username || '';

  // ---------------------------------------------------------------- session

  const applySession = useCallback((next) => {
    sessionRef.current = next;
    auth.saveSession(next);
    setSession(next);
    setProfile(next ? auth.profileFromToken(next.accessToken) : null);
  }, []);

  const getActiveToken = () => sessionRef.current?.accessToken || '';

  const signOut = useCallback(
    async (message) => {
      const current = sessionRef.current;
      applySession(null);
      setFeed([]);
      setBooklists([]);
      setNotificationsState({ loading: false, error: '', items: [] });
      window.history.pushState({}, '', DASHBOARD_PATH);
      setPath(DASHBOARD_PATH);
      if (message) setAuthNotice({ message, tone: 'error' });
      await auth.logout(current);
    },
    [applySession],
  );

  useEffect(() => {
    if (!session) return undefined;
    const check = async () => {
      const current = sessionRef.current;
      if (!auth.needsRefresh(current)) return;
      try {
        applySession(await auth.refresh(current));
      } catch {
        signOut('Your session expired. Please sign in again.');
      }
    };
    check();
    const interval = setInterval(check, SESSION_CHECK_MS);
    return () => clearInterval(interval);
  }, [Boolean(session)]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!authNotice) return undefined;
    const timeout = window.setTimeout(() => setAuthNotice(null), NOTICE_TIMEOUT_MS);
    return () => window.clearTimeout(timeout);
  }, [authNotice]);

  // ---------------------------------------------------------------- routing

  useEffect(() => {
    const handlePop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  useEffect(() => {
    if (path !== '/') return;
    window.history.replaceState({}, '', DASHBOARD_PATH);
    setPath(DASHBOARD_PATH);
  }, [path]);

  const navigate = (nextPath) => {
    setSidebarOpen(false);
    if (nextPath === path) return;
    window.history.pushState({}, '', nextPath);
    setPath(nextPath);
    window.scrollTo({ top: 0 });
  };

  const profileMatch = path.match(/^\/profile\/([^/]+)$/);
  const profileUsername = profileMatch ? decodeURIComponent(profileMatch[1]) : '';
  const bookMatch = path.match(/^\/book\/(.+)$/);
  const bookTitle = bookMatch ? decodeURIComponent(bookMatch[1]) : '';
  const isFriendsView = path === '/friends';
  const isNotificationsView = path === '/notifications';
  const isBooklistsView = path === BOOKLISTS_PATH;
  const isProfileView = Boolean(profileUsername);
  const isBookView = Boolean(bookTitle);

  // ---------------------------------------------------------------- data loading

  const loadFeed = async (tokenOverride) => {
    try {
      const token = tokenOverride || getActiveToken();
      const feedRes = await authFetch('/feed', token);
      const items = Array.isArray(feedRes?.feed) ? feedRes.feed : [];
      if (items.length > 0) {
        setFeed(items);
        setFeedSource('feed');
      } else {
        const recRes = await authFetch('/recommendations', token);
        const recommendations = Array.isArray(recRes?.recommendations) ? recRes.recommendations : [];
        setFeed(
          recommendations.map((rec, index) => ({
            id: `rec-${index}`,
            user: 'Socialbook',
            action: 'recommended',
            book: rec.title,
            rating: rec.avg,
            status: 'recommended',
            created_at: new Date().toISOString(),
            review: rec.reason,
          })),
        );
        setFeedSource('recommendations');
      }
      setAuthError('');
    } catch (err) {
      console.error('Failed to load feed', err);
      setAuthError(err.message || 'Failed to load feed.');
    }
  };

  const fetchProfile = async (name) => {
    setProfileState({ loading: true, error: '', data: null });
    try {
      const token = getActiveToken();
      const response = await fetch(apiUrl(`/profile/${name}`), {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Profile request failed: ${response.status}`);
      }
      const data = await response.json();
      setProfileState({ loading: false, error: '', data });
      setProfileImageForm(data?.imageUrl || '');
    } catch (err) {
      setProfileState({ loading: false, error: err.message || 'Failed to load profile.', data: null });
    }
  };

  const fetchBooklists = async (owner) => {
    try {
      const response = await fetch(apiUrl(`/booklists/${owner}`));
      if (!response.ok) throw new Error(`Booklists request failed: ${response.status}`);
      const data = await response.json();
      setBooklists(Array.isArray(data?.booklists) ? data.booklists : []);
    } catch {
      setBooklists([]);
    }
  };

  const fetchBooklistItems = async (booklistId) => {
    setBooklistItemsState({ loading: true, error: '' });
    try {
      const response = await fetch(apiUrl(`/booklists/${booklistId}/items`));
      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Booklist items request failed: ${response.status}`);
      }
      const data = await response.json();
      setBooklistItems(Array.isArray(data?.items) ? data.items : []);
      setBooklistItemsState({ loading: false, error: '' });
    } catch (err) {
      setBooklistItems([]);
      setBooklistItemsState({ loading: false, error: err.message || 'Unable to load booklist items.' });
    }
  };

  const fetchNotifications = async () => {
    const token = getActiveToken();
    if (!token) {
      setNotificationsState({ loading: false, error: 'Sign in to see notifications.', items: [] });
      return;
    }
    setNotificationsState((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const data = await authFetch('/notifications', token);
      const items = Array.isArray(data?.notifications) ? data.notifications : [];
      setNotificationsState({ loading: false, error: '', items });
    } catch (err) {
      setNotificationsState({ loading: false, error: err.message || 'Unable to load notifications.', items: [] });
    }
  };

  const reloadBook = async () => {
    const response = await fetch(apiUrl(`/books/${encodeURIComponent(bookTitle)}`));
    if (response.ok) {
      const data = await response.json();
      setBookState({ loading: false, error: '', data });
    }
  };

  const ownerName = () => username || profileState.data?.username || profileState.data?.preferred_username;

  // Initial load after sign-in (or restored session).
  useEffect(() => {
    if (!isAuthenticated) return;
    loadFeed();
    fetchNotifications();
  }, [isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!profileUsername) return;
    fetchProfile(profileUsername);
    fetchBooklists(profileUsername);
  }, [profileUsername]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!username || profileUsername) return;
    fetchBooklists(username);
  }, [username, profileUsername]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!booklists.length) {
      setActiveBooklistId('');
      setBooklistItems([]);
      return;
    }
    if (!activeBooklistId || !booklists.some((list) => list._id === activeBooklistId)) {
      setActiveBooklistId(booklists[0]._id);
    }
  }, [booklists, activeBooklistId]);

  useEffect(() => {
    if (!activeBooklistId) return;
    setBooklistActionState({ loading: false, error: '' });
    fetchBooklistItems(activeBooklistId);
  }, [activeBooklistId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!bookTitle) {
      setBookState({ loading: false, error: '', data: null });
      return undefined;
    }
    let active = true;
    setBookState({ loading: true, error: '', data: null });
    fetch(apiUrl(`/books/${encodeURIComponent(bookTitle)}`))
      .then(async (response) => {
        if (!response.ok) {
          const message = await response.text();
          throw new Error(message || `Book request failed: ${response.status}`);
        }
        return response.json();
      })
      .then((data) => active && setBookState({ loading: false, error: '', data }))
      .catch((err) => active && setBookState({ loading: false, error: err.message || 'Unable to load book.', data: null }));
    return () => {
      active = false;
    };
  }, [bookTitle]);

  useEffect(() => {
    if (!isFriendsView) return undefined;
    const token = getActiveToken();
    if (!token) {
      setFriendsState({ loading: false, error: 'Sign in to see friends.', friends: [] });
      return undefined;
    }
    let active = true;
    setFriendsState({ loading: true, error: '', friends: [] });
    authFetch('/friends', token)
      .then((data) => {
        if (!active) return;
        setFriendsState({ loading: false, error: '', friends: Array.isArray(data?.friends) ? data.friends : [] });
      })
      .catch((err) => {
        if (!active) return;
        setFriendsState({ loading: false, error: err.message || 'Unable to load friends.', friends: [] });
      });
    return () => {
      active = false;
    };
  }, [isFriendsView]);

  useEffect(() => {
    if (isNotificationsView) fetchNotifications();
  }, [isNotificationsView]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const query = searchQuery.trim();
    if (!query) {
      setSearchResults({ booklists: [], users: [] });
      setSearchState({ loading: false, error: '' });
      return undefined;
    }

    let active = true;
    const timer = setTimeout(async () => {
      setSearchState({ loading: true, error: '' });
      try {
        const booklistsPromise = fetch(apiUrl(`/booklists?search=${encodeURIComponent(query)}`))
          .then((response) => (response.ok ? response.json() : { booklists: [] }))
          .then((data) => (Array.isArray(data?.booklists) ? data.booklists : []));

        const token = getActiveToken();
        const usersPromise = token
          ? fetch(apiUrl(`/users?search=${encodeURIComponent(query)}`), {
              headers: { Authorization: `Bearer ${token}` },
            })
              .then(async (response) => {
                if (response.status === 404) return { users: [] };
                if (!response.ok) {
                  const message = await response.text();
                  throw new Error(message || `User search failed: ${response.status}`);
                }
                return response.json();
              })
              .then((data) => (Array.isArray(data?.users) ? data.users : []))
          : Promise.resolve([]);

        const [lists, users] = await Promise.all([booklistsPromise, usersPromise]);
        if (!active) return;
        setSearchResults({ booklists: lists, users });
        setSearchState({ loading: false, error: '' });
      } catch (err) {
        if (!active) return;
        setSearchState({ loading: false, error: err.message || 'Search failed.' });
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // ---------------------------------------------------------------- auth handlers

  const handleLoginChange = (event) => {
    const { name, value } = event.target;
    setLoginForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginState({ loading: true, error: '' });
    try {
      const next = await auth.login(loginForm.username.trim(), loginForm.password);
      applySession(next);
      setLoginForm({ username: '', password: '' });
      setLoginState({ loading: false, error: '' });
      setAuthNotice(null);
      setAuthError('');
      navigate(DASHBOARD_PATH);
    } catch (err) {
      setLoginState({ loading: false, error: err.message || 'Sign in failed.' });
    }
  };

  const handleSignupChange = (event) => {
    const { name, value } = event.target;
    setSignupForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSignup = async (event) => {
    event.preventDefault();
    setSignupState({ loading: true, error: '', success: false });
    try {
      const response = await fetch(apiUrl('/signup'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(signupForm),
      });
      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Signup failed: ${response.status}`);
      }
      setSignupState({ loading: false, error: '', success: true });
      setLoginForm({ username: signupForm.username, password: '' });
      setSignupForm(EMPTY_SIGNUP);
      setAuthNotice({ message: 'Account created. Sign in to continue.', tone: 'success' });
      setAuthView('signin');
    } catch (err) {
      setSignupState({ loading: false, error: err.message || 'Signup failed.', success: false });
    }
  };

  // ---------------------------------------------------------------- booklist handlers

  const handleBooklistChange = (event) => {
    const { name, value } = event.target;
    setBooklistForm((prev) => ({ ...prev, [name]: value }));
  };

  const openBooklistPicker = (targetBook) => {
    setBooklistPicker({ openFor: targetBook, selectedId: activeBooklistId || booklists[0]?._id || '' });
    setBooklistActionState({ loading: false, error: '' });
  };

  const closeBooklistPicker = () => {
    setBooklistPicker({ openFor: '', selectedId: '' });
    setBooklistActionState({ loading: false, error: '' });
  };

  useEffect(() => {
    if (!booklistPicker.openFor) return undefined;
    const close = () => closeBooklistPicker();
    const onKey = (event) => event.key === 'Escape' && close();
    document.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [booklistPicker.openFor]);

  const handleCreateBooklist = async (event) => {
    event.preventDefault();
    const token = getActiveToken();
    if (!token) {
      setAuthError('Sign in to create a booklist.');
      return;
    }
    try {
      await authFetch('/booklists', token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(booklistForm),
      });
      setBooklistForm({ name: '', description: '', visibility: 'public' });
      const owner = ownerName();
      if (owner) fetchBooklists(owner);
      setShowBooklistForm(false);
    } catch (err) {
      setBooklistActionState({ loading: false, error: err.message || 'Failed to create booklist.' });
      setShowBooklistForm(false);
    }
  };

  const handleAddToBooklist = async (selectedBookTitle, booklistIdOverride) => {
    const targetBooklistId = booklistIdOverride || activeBooklistId;
    if (!targetBooklistId) {
      setBooklistActionState({ loading: false, error: 'Create a list first.' });
      return;
    }
    const token = getActiveToken();
    if (!token) {
      setBooklistActionState({ loading: false, error: 'Sign in to update your lists.' });
      return;
    }
    setBooklistActionState({ loading: true, error: '' });
    try {
      await authFetch(`/booklists/${targetBooklistId}/items`, token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookId: selectedBookTitle }),
      });
      if (targetBooklistId === activeBooklistId) fetchBooklistItems(activeBooklistId);
      const owner = ownerName();
      if (owner) fetchBooklists(owner);
      closeBooklistPicker();
    } catch (err) {
      setBooklistActionState({ loading: false, error: err.message || 'Unable to add book to list.' });
    }
  };

  const handleDeleteBooklist = async (booklistId) => {
    const token = getActiveToken();
    if (!token) {
      setBooklistDeleteState({ loading: false, error: 'Sign in to delete booklists.' });
      return;
    }
    if (!window.confirm('Delete this booklist? This cannot be undone.')) return;
    setBooklistDeleteState({ loading: true, error: '' });
    try {
      await authFetch(`/booklists/${booklistId}`, token, { method: 'DELETE' });
      setBooklists((prev) => prev.filter((list) => list._id !== booklistId));
      if (activeBooklistId === booklistId) {
        setActiveBooklistId('');
        setBooklistItems([]);
      }
      setBooklistDeleteState({ loading: false, error: '' });
    } catch (err) {
      setBooklistDeleteState({ loading: false, error: err.message || 'Unable to delete booklist.' });
    }
  };

  // ---------------------------------------------------------------- profile handlers

  const handleProfileImageSave = async () => {
    const token = getActiveToken();
    if (!token) {
      setProfileImageState({ loading: false, error: 'Sign in to update your profile image.', success: false });
      return;
    }
    if (!profileImageForm.trim()) {
      setProfileImageState({ loading: false, error: 'Add an image URL first.', success: false });
      return;
    }
    setProfileImageState({ loading: true, error: '', success: false });
    try {
      await authFetch('/profile/image', token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: profileImageForm.trim() }),
      });
      setProfileImageState({ loading: false, error: '', success: true });
      if (profileUsername) fetchProfile(profileUsername);
    } catch (err) {
      setProfileImageState({ loading: false, error: err.message || 'Unable to update profile image.', success: false });
    }
  };

  // ---------------------------------------------------------------- book handlers

  const handleBookReviewChange = (event) => {
    const { name, value } = event.target;
    setBookReviewForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleBookReviewSubmit = async (event) => {
    event.preventDefault();
    if (!bookTitle) return;
    const token = getActiveToken();
    if (!token) {
      setBookReviewState({ loading: false, error: 'Sign in to add a review.', success: false });
      return;
    }
    const rating = Number(bookReviewForm.rating);
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      setBookReviewState({ loading: false, error: 'Choose a rating from 1 to 5 stars.', success: false });
      return;
    }
    if (!bookReviewForm.review.trim() || !bookReviewForm.genre.trim()) {
      setBookReviewState({ loading: false, error: 'Add a review and a genre.', success: false });
      return;
    }
    setBookReviewState({ loading: true, error: '', success: false });
    try {
      await authFetch(`/books/${encodeURIComponent(bookTitle)}/reviews`, token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          review: bookReviewForm.review.trim(),
          genre: bookReviewForm.genre.trim(),
          status: bookReviewForm.status,
          coverUrl: bookReviewForm.coverUrl?.trim() || undefined,
        }),
      });
      setBookReviewForm(EMPTY_REVIEW);
      setBookReviewState({ loading: false, error: '', success: true });
      loadFeed(token);
      reloadBook();
    } catch (err) {
      setBookReviewState({ loading: false, error: err.message || 'Unable to add review.', success: false });
    }
  };

  const handleCommentSubmit = async (reviewId) => {
    const token = getActiveToken();
    const message = (commentDrafts[reviewId] || '').trim();
    if (!token) return setCommentState({ loading: false, error: 'Sign in to comment.' });
    if (!message) return setCommentState({ loading: false, error: 'Write a comment first.' });
    setCommentState({ loading: true, error: '' });
    try {
      await authFetch(`/reviews/${reviewId}/comments`, token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });
      setCommentDrafts((prev) => ({ ...prev, [reviewId]: '' }));
      setCommentState({ loading: false, error: '' });
      reloadBook();
    } catch (err) {
      setCommentState({ loading: false, error: err.message || 'Unable to comment.' });
    }
    return undefined;
  };

  const handleReplySubmit = async (reviewId, commentId) => {
    const token = getActiveToken();
    const message = (replyDrafts[commentId] || '').trim();
    if (!token) return setReplyState({ loading: false, error: 'Sign in to reply.' });
    if (!message) return setReplyState({ loading: false, error: 'Write a reply first.' });
    setReplyState({ loading: true, error: '' });
    try {
      await authFetch(`/comments/${commentId}/replies`, token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, reviewId }),
      });
      setReplyDrafts((prev) => ({ ...prev, [commentId]: '' }));
      setReplyState({ loading: false, error: '' });
      reloadBook();
    } catch (err) {
      setReplyState({ loading: false, error: err.message || 'Unable to reply.' });
    }
    return undefined;
  };

  // ---------------------------------------------------------------- friends handlers

  const handleAddFriend = async (event) => {
    event.preventDefault();
    const token = getActiveToken();
    if (!token) {
      setFriendsState((prev) => ({ ...prev, error: 'Sign in to add friends.' }));
      return;
    }
    const friendId = friendForm.username.trim();
    if (!friendId) {
      setFriendsState((prev) => ({ ...prev, error: 'Enter a username.' }));
      return;
    }
    try {
      await authFetch('/friends', token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ friendId }),
      });
      setFriendForm({ username: '' });
      const data = await authFetch('/friends', token);
      setFriendsState({ loading: false, error: '', friends: Array.isArray(data?.friends) ? data.friends : [] });
    } catch (err) {
      setFriendsState((prev) => ({ ...prev, error: err.message || 'Unable to add friend.' }));
    }
  };

  const loadFriendBooklists = async (friendId) => {
    const token = getActiveToken();
    if (!token) return;
    try {
      const data = await authFetch(`/friends/${encodeURIComponent(friendId)}/booklists`, token);
      setFriendBooklists((prev) => ({ ...prev, [friendId]: Array.isArray(data?.booklists) ? data.booklists : [] }));
    } catch {
      setFriendBooklists((prev) => ({ ...prev, [friendId]: [] }));
    }
  };

  // ---------------------------------------------------------------- render

  if (!isAuthenticated) {
    return (
      <AuthScreen
        view={authView}
        onViewChange={setAuthView}
        notice={authNotice}
        onDismissNotice={() => setAuthNotice(null)}
        authError={authError}
        loginForm={loginForm}
        loginState={loginState}
        onLoginChange={handleLoginChange}
        onLoginSubmit={handleLogin}
        signupForm={signupForm}
        signupState={signupState}
        onSignupChange={handleSignupChange}
        onSignupSubmit={handleSignup}
      />
    );
  }

  const displayName =
    profile?.firstName || profile?.lastName
      ? `${profile?.firstName ?? ''} ${profile?.lastName ?? ''}`.trim()
      : username || 'Reader';
  const isAdmin = auth.getTokenRoles(getActiveToken()).some((role) => ADMIN_ROLES.includes(role));

  if (isAdmin) {
    return <AdminView displayName={displayName} onRefresh={() => loadFeed()} onLogout={() => signOut()} />;
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredFeed = normalizedQuery
    ? feed.filter((item) =>
        [item.book, item.user, item.status].some((value) => value?.toLowerCase().includes(normalizedQuery)),
      )
    : feed;
  const filteredBooks = normalizedQuery
    ? Array.from(new Set(feed.map((item) => item.book).filter((book) => book?.toLowerCase().includes(normalizedQuery))))
    : [];
  const activeBooklist = booklists.find((list) => list._id === activeBooklistId);
  const isOwnProfile = Boolean(profileUsername) && profileUsername === username;
  const notificationCount = notificationsState.items.length;

  const renderPicker = (title, label = false) => (
    <BooklistPicker
      bookTitle={title}
      booklists={booklists}
      picker={booklistPicker}
      actionState={booklistActionState}
      onOpen={openBooklistPicker}
      onClose={closeBooklistPicker}
      onSelect={(selectedId) => setBooklistPicker((prev) => ({ ...prev, selectedId }))}
      onAdd={handleAddToBooklist}
      onCreateList={() => {
        closeBooklistPicker();
        setShowBooklistForm(true);
        navigate(BOOKLISTS_PATH);
      }}
      label={label}
    />
  );

  const navGroups = [
    {
      title: '',
      items: [
        { icon: 'home', label: 'Home', active: path === DASHBOARD_PATH, onClick: () => navigate(DASHBOARD_PATH) },
        { icon: 'list', label: 'Booklists', active: isBooklistsView, onClick: () => navigate(BOOKLISTS_PATH) },
      ],
    },
    {
      title: 'Community',
      items: [
        { icon: 'users', label: 'Friends', active: isFriendsView, onClick: () => navigate('/friends') },
        {
          icon: 'bell',
          label: 'Notifications',
          active: isNotificationsView,
          onClick: () => navigate('/notifications'),
          badge: notificationCount > 99 ? '99+' : notificationCount,
        },
      ],
    },
    {
      title: 'Account',
      items: [
        {
          icon: 'user',
          label: 'Profile',
          active: isOwnProfile,
          onClick: () => navigate(`/profile/${username}`),
          disabled: !username,
        },
      ],
    },
  ];

  let page;
  if (isNotificationsView) {
    page = {
      title: 'Notifications',
      subtitle: 'Replies to your comments and updates to booklists you follow.',
      body: <NotificationsView state={notificationsState} onRefresh={fetchNotifications} />,
    };
  } else if (isFriendsView) {
    page = {
      title: 'Friends',
      subtitle: 'Follow readers and browse what they are collecting.',
      body: (
        <FriendsView
          state={friendsState}
          form={friendForm}
          onChange={(event) => setFriendForm({ username: event.target.value })}
          onAdd={handleAddFriend}
          friendBooklists={friendBooklists}
          onLoadBooklists={loadFriendBooklists}
          navigate={navigate}
        />
      ),
    };
  } else if (isBookView) {
    page = {
      title: bookTitle,
      back: true,
      body: (
        <BookView
          title={bookTitle}
          state={bookState}
          form={bookReviewForm}
          formState={bookReviewState}
          onFormChange={handleBookReviewChange}
          onRate={(value) => setBookReviewForm((prev) => ({ ...prev, rating: value }))}
          onSubmit={handleBookReviewSubmit}
          onMarkRead={() => setBookReviewForm((prev) => ({ ...prev, status: 'finished' }))}
          picker={renderPicker(bookTitle, true)}
          commentDrafts={commentDrafts}
          onCommentDraft={(id, value) => setCommentDrafts((prev) => ({ ...prev, [id]: value }))}
          onComment={handleCommentSubmit}
          commentState={commentState}
          replyDrafts={replyDrafts}
          onReplyDraft={(id, value) => setReplyDrafts((prev) => ({ ...prev, [id]: value }))}
          onReply={handleReplySubmit}
          replyState={replyState}
        />
      ),
    };
  } else if (isProfileView) {
    page = {
      title: isOwnProfile ? 'Your profile' : 'Profile',
      back: !isOwnProfile,
      body: (
        <ProfileView
          username={profileUsername}
          state={profileState}
          booklists={booklists}
          isOwn={isOwnProfile}
          imageForm={profileImageForm}
          onImageChange={(event) => setProfileImageForm(event.target.value)}
          onImageSave={handleProfileImageSave}
          imageState={profileImageState}
          navigate={navigate}
        />
      ),
    };
  } else if (isBooklistsView) {
    page = {
      title: 'Booklists',
      subtitle: 'Organise books into collections and share them with friends.',
      action: (
        <button className="btn btn-primary" type="button" onClick={() => setShowBooklistForm(true)}>
          <Icon name="plus" size={16} /> New booklist
        </button>
      ),
      body: (
        <BooklistsView
          booklists={booklists}
          activeBooklist={activeBooklist}
          activeBooklistId={activeBooklistId}
          onSelect={setActiveBooklistId}
          items={booklistItems}
          itemsState={booklistItemsState}
          actionState={booklistActionState}
          deleteState={booklistDeleteState}
          canDelete={(list) => list.ownerId === (username || profileState.data?.username)}
          onDelete={handleDeleteBooklist}
          showForm={showBooklistForm}
          setShowForm={setShowBooklistForm}
          form={booklistForm}
          onFormChange={handleBooklistChange}
          onCreate={handleCreateBooklist}
          navigate={navigate}
        />
      ),
    };
  } else {
    page = {
      title: `Welcome back, ${profile?.firstName || displayName}`,
      subtitle: 'Here is what your community has been reading.',
      body: (
        <DashboardView
          navigate={navigate}
          booklists={booklists}
          profile={profile}
          feed={feed}
          filteredFeed={filteredFeed}
          feedSource={feedSource}
          authError={authError}
          query={searchQuery.trim()}
          searchState={searchState}
          searchResults={{ books: filteredBooks, booklists: searchResults.booklists, users: searchResults.users }}
          expandedItems={expandedItems}
          onToggleItem={(key) =>
            setExpandedItems((prev) => {
              const next = new Set(prev);
              if (next.has(key)) next.delete(key);
              else next.add(key);
              return next;
            })
          }
          onRefresh={() => {
            setSearchQuery('');
            loadFeed();
          }}
          renderPicker={renderPicker}
        />
      ),
    };
  }

  return (
    <div className="app">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        items={navGroups}
        profile={profile}
        displayName={displayName}
        onLogout={() => signOut()}
      />

      <div className="main">
        <header className="topbar">
          <button
            className="btn btn-icon btn-ghost menu-toggle"
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Icon name="menu" />
          </button>
          <div className="search">
            <Icon name="search" size={16} />
            <input
              type="search"
              placeholder="Search books, booklists and readers"
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                if (path !== DASHBOARD_PATH && event.target.value.trim()) navigate(DASHBOARD_PATH);
              }}
              aria-label="Search"
            />
            {searchQuery && (
              <button className="search-clear" type="button" onClick={() => setSearchQuery('')} aria-label="Clear search">
                <Icon name="x" size={14} />
              </button>
            )}
          </div>
          <button
            className="btn btn-icon btn-ghost topbar-bell"
            type="button"
            onClick={() => navigate('/notifications')}
            aria-label={`Notifications${notificationCount ? ` (${notificationCount})` : ''}`}
          >
            <Icon name="bell" />
            {notificationCount > 0 && <span className="dot" aria-hidden="true" />}
          </button>
        </header>

        <main className="page">
          <div className="page-header">
            <div>
              {page.back && (
                <button className="back-link" type="button" onClick={() => window.history.back()}>
                  <Icon name="back" size={15} /> Back
                </button>
              )}
              <h1 className="page-title">{page.title}</h1>
              {page.subtitle && <p className="page-subtitle">{page.subtitle}</p>}
            </div>
            {page.action}
          </div>
          {page.body}
        </main>
      </div>
    </div>
  );
};

export default App;
