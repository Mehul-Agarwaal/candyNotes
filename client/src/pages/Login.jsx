import { Candy } from 'lucide-react';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';

export default function Login({ onGuest }) {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <Card className="p-8 max-w-md w-full text-center">
        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[#FF5FA2]/15 text-[#FF5FA2] flex items-center justify-center">
          <Candy className="w-8 h-8" aria-hidden="true" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#FF5FA2] mb-1">Candy Notes</h1>
        <p className="text-sm opacity-75 mb-6">Your sweet little notebook</p>

        <div className="flex flex-col gap-3">
          <a
            href="/api/auth/google"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#FF5FA2] text-white font-semibold hover:brightness-105 transition shadow-sm"
          >
            Sign in with Google
          </a>
          <Button variant="secondary" size="lg" onClick={onGuest}>
            Try as guest
          </Button>
        </div>
      </Card>
    </main>
  );
}
