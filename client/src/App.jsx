import { useState } from 'react';
import { useAuth } from './hooks/useAuth.js';
import Login from './pages/Login.jsx';

export default function App() {
  const { user, loading, logout } = useAuth();
  const [guest, setGuest] = useState(false);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <p className="text-sm opacity-75">Loading...</p>
      </main>
    );
  }

  if (!user && !guest) {
    return <Login onGuest={() => setGuest(true)} />;
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-md p-8 max-w-md w-full text-center">
        <h1 className="text-3xl font-bold text-[#FF5FA2] mb-2">Candy Notes</h1>
        <p className="text-sm opacity-80 mb-4">
          {user ? `Signed in as ${user.name} (${user.email})` : 'Guest mode (local only)'}
        </p>
        {user ? (
          <button
            type="button"
            onClick={logout}
            className="px-5 py-2 rounded-full bg-[#3B2A2F] text-white text-sm font-semibold cursor-pointer"
          >
            Sign out
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setGuest(false)}
            className="px-5 py-2 rounded-full border border-[#3B2A2F]/20 text-sm font-semibold cursor-pointer"
          >
            Back to sign in
          </button>
        )}
      </div>
    </main>
  );
}
