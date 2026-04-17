import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/client';
import { useApp } from '../context/AppContext';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

declare global {
  interface Window {
    google: any;
  }
}

function GoogleButton({ onSuccess, label }: { onSuccess: (token: string) => void; label: string }) {
  const handleClick = () => {
    if (!GOOGLE_CLIENT_ID) {
      alert('Google Client ID not configured. Add VITE_GOOGLE_CLIENT_ID to your .env file.');
      return;
    }
    const client = window.google?.accounts?.oauth2?.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: 'openid email profile',
      callback: (response: any) => {
        if (response.access_token) onSuccess(response.access_token);
      },
    });
    client?.requestAccessToken();
  };

  // Load Google script once
  if (!document.getElementById('google-gsi')) {
    const script = document.createElement('script');
    script.id = 'google-gsi';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    document.head.appendChild(script);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="w-full flex items-center justify-center gap-3 border border-gray-200 rounded-2xl py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
    >
      {/* Google logo SVG */}
      <svg width="18" height="18" viewBox="0 0 48 48">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
        <path fill="none" d="M0 0h48v48H0z"/>
      </svg>
      {label}
    </button>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setAuth, showToast } = useApp();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [phoneError, setPhoneError] = useState('');

  const redirect = searchParams.get('redirect') || '/';

  const validatePhone = (phone: string) => {
    if (!phone) return ''; // optional field
    if (!/^\d{10}$/.test(phone)) return 'Phone number must be exactly 10 digits';
    return '';
  };

  const doLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginForm.email || !loginForm.password) {
      showToast('Please fill all fields', 'error'); return;
    }
    setLoading(true);
    try {
      const res = await authApi.login(loginForm.email, loginForm.password);
      if (res.data.ok && res.data.data) {
        setAuth(res.data.data.user, res.data.data.token);
        showToast(`Welcome back, ${res.data.data.user.name}!`);
        if (res.data.data.user.role === 'admin') navigate('/admin');
        else navigate(redirect);
      }
    } catch (e: any) {
      showToast(e.response?.data?.message || 'Login failed', 'error');
    }
    setLoading(false);
  };

  const doRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regForm.name || !regForm.email || !regForm.password) {
      showToast('Please fill required fields', 'error'); return;
    }
    const pErr = validatePhone(regForm.phone);
    if (pErr) { setPhoneError(pErr); return; }
    if (regForm.password !== regForm.confirm) {
      showToast('Passwords do not match', 'error'); return;
    }
    if (regForm.password.length < 6) {
      showToast('Password must be at least 6 characters', 'error'); return;
    }
    setLoading(true);
    try {
      const res = await authApi.register({
        name: regForm.name, email: regForm.email,
        password: regForm.password, phone: regForm.phone
      });
      if (res.data.ok && res.data.data) {
        setAuth(res.data.data.user, res.data.data.token);
        showToast('Account created! Welcome to Vigoto!');
        navigate(redirect);
      }
    } catch (e: any) {
      showToast(e.response?.data?.message || 'Registration failed', 'error');
    }
    setLoading(false);
  };

  const handleGoogleSuccess = async (accessToken: string) => {
    setLoading(true);
    try {
      const res = await authApi.googleAuth(accessToken);
      if (res.data.ok && res.data.data) {
        setAuth(res.data.data.user, res.data.data.token);
        showToast(`Welcome, ${res.data.data.user.name}!`);
        if (res.data.data.user.role === 'admin') navigate('/admin');
        else navigate(redirect);
      }
    } catch (e: any) {
      showToast(e.response?.data?.message || 'Google sign-in failed', 'error');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="font-serif text-3xl font-semibold text-primary mb-1">Vigoto</h1>
          <p className="text-gray-400 text-sm">Your fashion destination</p>
        </div>

        {/* Tabs */}
        <div className="bg-gray-100 p-1 rounded-2xl flex mb-6">
          {(['login', 'register'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-colors
                ${tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400'}`}>
              {t === 'login' ? 'Sign In' : 'Register'}
            </button>
          ))}
        </div>

        {tab === 'login' ? (
          <div className="space-y-4">
            {/* Google Button */}
            <GoogleButton onSuccess={handleGoogleSuccess} label="Continue with Google" />

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-xs text-gray-400 font-medium">or sign in with email</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            <form onSubmit={doLogin} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Email</label>
                <input
                  type="email" value={loginForm.email}
                  onChange={e => setLoginForm(p => ({ ...p, email: e.target.value }))}
                  placeholder="you@example.com"
                  className="w-full mt-1 px-4 py-3 border border-gray-200 rounded-2xl text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Password</label>
                <input
                  type="password" value={loginForm.password}
                  onChange={e => setLoginForm(p => ({ ...p, password: e.target.value }))}
                  placeholder="••••••••"
                  className="w-full mt-1 px-4 py-3 border border-gray-200 rounded-2xl text-sm outline-none focus:border-primary"
                />
              </div>
              <button type="submit" disabled={loading}
                className="w-full bg-primary text-white py-3.5 rounded-2xl font-bold text-base disabled:opacity-60 mt-2">
                {loading ? 'Signing in…' : 'Sign In'}
              </button>

              {/* Demo creds */}
              <div className="bg-gray-50 rounded-2xl p-3 text-xs text-gray-500 space-y-1">
                <p className="font-semibold text-gray-600 mb-1">Demo credentials</p>
                <p>User: user@test.com / Test@123</p>
                <p>Admin: admin@vigoto.com / Admin@123</p>
              </div>
            </form>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Google Button */}
            <GoogleButton onSuccess={handleGoogleSuccess} label="Continue with Google" />

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-xs text-gray-400 font-medium">or register with email</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            <form onSubmit={doRegister} className="space-y-3">
              {[
                { field: 'name', label: 'Full Name *', type: 'text', placeholder: 'Priya Sharma' },
                { field: 'email', label: 'Email *', type: 'email', placeholder: 'you@example.com' },
                { field: 'password', label: 'Password *', type: 'password', placeholder: 'Min 6 characters' },
                { field: 'confirm', label: 'Confirm Password *', type: 'password', placeholder: 'Repeat password' },
              ].map(f => (
                <div key={f.field}>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{f.label}</label>
                  <input type={f.type} placeholder={f.placeholder}
                    value={(regForm as any)[f.field]}
                    onChange={e => setRegForm(p => ({ ...p, [f.field]: e.target.value }))}
                    className="w-full mt-1 px-4 py-3 border border-gray-200 rounded-2xl text-sm outline-none focus:border-primary"
                  />
                </div>
              ))}

              {/* Phone field with validation */}
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Phone (10 digits)</label>
                <input
                  type="tel"
                  placeholder="9876543210"
                  maxLength={10}
                  value={regForm.phone}
                  onChange={e => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setRegForm(p => ({ ...p, phone: val }));
                    setPhoneError(validatePhone(val));
                  }}
                  className={`w-full mt-1 px-4 py-3 border rounded-2xl text-sm outline-none focus:border-primary
                    ${phoneError ? 'border-red-400' : 'border-gray-200'}`}
                />
                {phoneError && <p className="text-xs text-red-500 mt-1">{phoneError}</p>}
                {regForm.phone.length > 0 && !phoneError && (
                  <p className="text-xs text-green-500 mt-1">{regForm.phone.length}/10 digits ✓</p>
                )}
              </div>

              <button type="submit" disabled={loading}
                className="w-full bg-primary text-white py-3.5 rounded-2xl font-bold text-base disabled:opacity-60 mt-1">
                {loading ? 'Creating account…' : 'Create Account'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
