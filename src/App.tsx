import { useState, useEffect } from 'react';
import Auth from './components/Auth';
import TodoApp from './components/TodoApp';
import { validateToken, getStoredToken } from './api/frappe';

type AuthState = 'checking' | 'authenticated' | 'unauthenticated';

export default function App() {
  const [authState, setAuthState] = useState<AuthState>(
    getStoredToken() ? 'checking' : 'unauthenticated'
  );
  const [user, setUser] = useState<string | null>(null);

  // On mount, validate any existing stored token
  useEffect(() => {
    if (authState !== 'checking') return;
    validateToken()
      .then((fullName) => {
        setUser(fullName);
        setAuthState('authenticated');
      })
      .catch(() => setAuthState('unauthenticated'));
  }, []);

  if (authState === 'checking') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-400 text-sm">Verifying session…</p>
      </div>
    );
  }

  return authState === 'authenticated' && user ? (
    <TodoApp user={user} onLogout={() => { setUser(null); setAuthState('unauthenticated'); }} />
  ) : (
    <Auth onLogin={(fullName) => { setUser(fullName); setAuthState('authenticated'); }} />
  );
}
