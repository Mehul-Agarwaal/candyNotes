import { useEffect, useState } from 'react';

export default function App() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => setHealth(data))
      .catch(() => setHealth({ ok: false }));
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-md p-8 max-w-md w-full text-center">
        <h1 className="text-3xl font-bold text-[#FF5FA2] mb-2">Candy Notes</h1>
        <p className="text-sm opacity-80 mb-4">Your sweet little notebook</p>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFF8F0] text-sm">
          <span>API Health:</span>
          <span className="font-semibold">
            {health === null ? 'Checking...' : health.ok ? 'Connected' : 'Unavailable'}
          </span>
        </div>
      </div>
    </main>
  );
}
