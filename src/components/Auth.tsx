import { useState } from 'react';
import { login, signUp } from '../api/frappe';

interface AuthProps {
  onLogin: (fullName: string) => void;
}

type Mode = 'login' | 'signup';

export default function Auth({ onLogin }: AuthProps) {
  const [mode, setMode] = useState<Mode>('login');
  const [usr, setUsr] = useState('');
  const [fullName, setFullName] = useState('');
  const [pwd, setPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError('');
    setSuccess('');
    setUsr('');
    setFullName('');
    setPwd('');
    setConfirmPwd('');
  };

  const handleLogin = async (e: { preventDefault(): void }) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(usr, pwd);
      onLogin(data.full_name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: { preventDefault(): void }) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (pwd !== confirmPwd) {
      setError('Passwords do not match.');
      return;
    }
    if (pwd.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const msg = await signUp(usr, fullName, pwd);
      setSuccess(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans text-gray-900">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-light tracking-tight text-gray-900">
          {mode === 'login' ? 'Sign in to your account' : 'Create an account'}
        </h2>
        <p className="mt-2 text-center text-sm text-gray-500">Powered by Frappe</p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        {/* Tab switcher */}
        <div className="flex rounded-xl overflow-hidden border border-gray-200 mb-4">
          <button
            onClick={() => switchMode('login')}
            className={`flex-1 py-2 text-sm font-medium transition-colors ${
              mode === 'login' ? 'bg-black text-white' : 'bg-white text-gray-500 hover:text-gray-900'
            }`}
          >
            Sign in
          </button>
          <button
            onClick={() => switchMode('signup')}
            className={`flex-1 py-2 text-sm font-medium transition-colors ${
              mode === 'signup' ? 'bg-black text-white' : 'bg-white text-gray-500 hover:text-gray-900'
            }`}
          >
            Sign up
          </button>
        </div>

        <div className="bg-white py-8 px-4 shadow-sm rounded-2xl sm:px-10 border border-gray-100">
          {/* ── Login form ── */}
          {mode === 'login' && (
            <form className="space-y-6" onSubmit={handleLogin}>
              <div>
                <label htmlFor="usr" className="block text-sm font-medium text-gray-700">
                  Email / Username
                </label>
                <input
                  id="usr"
                  type="text"
                  autoComplete="username"
                  required
                  value={usr}
                  onChange={(e) => setUsr(e.target.value)}
                  className="mt-1 appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-black focus:border-black sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={pwd}
                  onChange={(e) => setPwd(e.target.value)}
                  className="mt-1 appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-black focus:border-black sm:text-sm"
                />
              </div>

              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-md px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-black hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          )}

          {/* ── Sign-up form ── */}
          {mode === 'signup' && (
            <form className="space-y-6" onSubmit={handleSignUp}>
              <div>
                <label htmlFor="signup-name" className="block text-sm font-medium text-gray-700">
                  Full name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-black focus:border-black sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-sm font-medium text-gray-700">
                  Email address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={usr}
                  onChange={(e) => setUsr(e.target.value)}
                  className="mt-1 appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-black focus:border-black sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="signup-pwd" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <input
                  id="signup-pwd"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={pwd}
                  onChange={(e) => setPwd(e.target.value)}
                  className="mt-1 appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-black focus:border-black sm:text-sm"
                />
              </div>

              <div>
                <label htmlFor="signup-confirm-pwd" className="block text-sm font-medium text-gray-700">
                  Confirm password
                </label>
                <input
                  id="signup-confirm-pwd"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  className={`mt-1 appearance-none block w-full px-3 py-2 border rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-black focus:border-black sm:text-sm ${
                    confirmPwd && confirmPwd !== pwd ? 'border-red-400' : 'border-gray-300'
                  }`}
                />
                {confirmPwd && confirmPwd !== pwd && (
                  <p className="mt-1 text-xs text-red-500">Passwords do not match</p>
                )}
              </div>

              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-md px-3 py-2">
                  {error}
                </p>
              )}

              {success && (
                <div className="text-sm text-green-700 bg-green-50 border border-green-100 rounded-md px-3 py-2">
                  <p className="font-medium">Registration successful!</p>
                  <p className="mt-1">{success}</p>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="mt-2 text-black underline underline-offset-2"
                  >
                    Go to sign in →
                  </button>
                </div>
              )}

              {!success && (
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-black hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Creating account…' : 'Create account'}
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
