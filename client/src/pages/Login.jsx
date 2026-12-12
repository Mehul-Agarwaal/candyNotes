export default function Login({ onGuest }) {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-md p-8 max-w-md w-full text-center">
        <h1 className="text-3xl font-bold text-[#FF5FA2] mb-2">Candy Notes</h1>
        <p className="text-sm opacity-80 mb-6">Your sweet little notebook</p>

        <div className="flex flex-col gap-3">
          <a
            href="/api/auth/google"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#FF5FA2] text-white font-semibold hover:opacity-90 transition"
          >
            Sign in with Google
          </a>
          <button
            type="button"
            onClick={onGuest}
            className="inline-flex items-center justify-center px-5 py-3 rounded-full border border-[#3B2A2F]/20 text-sm font-semibold hover:bg-[#FFF8F0] transition cursor-pointer"
          >
            Try as guest
          </button>
        </div>
      </div>
    </main>
  );
}
