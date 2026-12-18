import { Eye, EyeOff, Lock, Mail, Rocket, Shield, User } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Avatar } from '../components/Avatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../hooks/useToast.js';
import { extractErrorMessage } from '../services/api.js';

export function LoginPage() {
  const { isAuthenticated, hasUsers, demoAccounts, login, bootstrapDemo } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const passwordInputRef = useRef(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [demoPass, setDemoPass] = useState('');
  const [bootstrapping, setBootstrapping] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      showToast('Signed in to SprintDesk');
      navigate('/dashboard');
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLaunchDemo = async (e) => {
    e.preventDefault();
    setError('');
    if (demoPass.length < 6) {
      setError('Choose a presentation password of at least 6 characters to initialize the demo.');
      return;
    }
    setBootstrapping(true);
    try {
      await bootstrapDemo(demoPass);
      showToast('Demo workspace & 4 team accounts launched');
      navigate('/dashboard');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not initialize demo workspace'));
    } finally {
      setBootstrapping(false);
    }
  };

  const handleSelectDemoEmail = (selectedEmail) => {
    setEmail(selectedEmail);
    setError('');
    passwordInputRef.current?.focus();
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-4xl">
        <div className="flex items-center justify-center gap-2.5 mb-8">
          <svg
            width="32"
            height="32"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <rect width="28" height="28" rx="6" fill="#4F46E5" />
            <path d="M8 9.5H20M8 14H15.5M8 18.5H12.5" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="19" cy="18.5" r="2.2" fill="#A5B4FC" />
          </svg>
          <span className="text-2xl font-bold tracking-tight text-slate-900">SprintDesk</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Sign In Card */}
          <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 shadow-xs flex flex-col justify-between">
            <div>
              <h1 className="text-xl font-semibold text-slate-900">Sign in to your workspace</h1>
              <p className="mt-1 text-sm text-slate-500">
                Track engineering sprints, tasks, and bug resolutions in one place.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@sprintdesk.io"
                      className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      ref={passwordInputRef}
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-10 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  {submitting ? 'Signing in...' : 'Sign in'}
                </button>
              </form>
            </div>

            <p className="mt-6 text-center text-sm text-slate-600">
              New to SprintDesk?{' '}
              <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-700">
                Create an account
              </Link>
            </p>
          </div>

          {/* Built-in Demo Email Accounts & Launcher Card */}
          <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-slate-900">Built-In Demo Accounts</h2>
                <span className="font-mono text-xs text-indigo-700">
                  {hasUsers ? 'Click email to fill' : 'Ready to launch'}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                {hasUsers
                  ? 'Select a demo email below to pre-fill sign-in and test Admin vs. Developer views.'
                  : 'Launch SprintDesk with 4 team accounts, 4 projects, 12 tasks, 5 bugs, and comments.'}
              </p>

              <div className="mt-5 divide-y divide-slate-100 rounded-md border border-slate-200">
                {demoAccounts.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={!hasUsers}
                    onClick={() => handleSelectDemoEmail(acc.email)}
                    className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                      hasUsers
                        ? 'hover:bg-slate-50 cursor-pointer'
                        : 'cursor-default bg-slate-50/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={acc.name} color={acc.avatarColor} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{acc.name}</p>
                        <p className="font-mono text-xs text-slate-500 truncate">{acc.email}</p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium shrink-0 ${
                        acc.role === 'Admin' ? 'text-indigo-700' : 'text-slate-600'
                      }`}
                    >
                      {acc.role === 'Admin' ? (
                        <Shield className="h-3.5 w-3.5" />
                      ) : (
                        <User className="h-3.5 w-3.5" />
                      )}
                      {acc.role}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {!hasUsers ? (
              <form onSubmit={handleLaunchDemo} className="mt-5 pt-5 border-t border-slate-200 space-y-3">
                <div>
                  <label htmlFor="demo-bootstrap-pass" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Set demo password for these 4 accounts (min 6 chars)
                  </label>
                  <input
                    id="demo-bootstrap-pass"
                    type="password"
                    required
                    minLength={6}
                    value={demoPass}
                    onChange={(e) => setDemoPass(e.target.value)}
                    placeholder="Choose a password for your presentation"
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                  />
                </div>
                <button
                  type="submit"
                  disabled={bootstrapping}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
                >
                  <Rocket className="h-4 w-4" />
                  <span>{bootstrapping ? 'Launching Workspace...' : 'Initialize Demo & Sign In as Admin'}</span>
                </button>
              </form>
            ) : (
              <p className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500">
                Sign in with any email above using the workspace password you configured, or{' '}
                <Link to="/register" className="font-medium text-indigo-600 hover:underline">
                  register a new Developer account
                </Link>
                .
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
