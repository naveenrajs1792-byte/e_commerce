import { useState } from 'react';

interface FooterProps {
  onNavigate: (sectionId: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'subscribed'>('idle');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStatus('error');
      return;
    }
    setStatus('subscribed');
    setEmail('');
  };

  return (
    <footer className="relative z-20 border-t border-[rgba(20,20,19,0.09)] bg-[#141413] py-16 text-[#F4F4F1]">
      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-12 px-6 md:grid-cols-12 md:px-10">
        <div className="md:col-span-5">
          <span className="display-font text-xl font-bold tracking-[0.06em]">SOLEN</span>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#B5B5AE]">
            Architectural performance footwear engineered in small batches for road, trail, and daily recovery.
          </p>
          <p className="mt-6 text-xs text-[#8E8E86]">
            © {new Date().getFullYear()} Solen Footwear Studio. All rights reserved.
          </p>
        </div>

        <div className="md:col-span-3">
          <h3 className="text-xs font-semibold text-[#F4F4F1]">Navigation</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-[#B5B5AE]">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('overview')}
                className="hover:text-[#F4F4F1] transition-colors cursor-pointer"
              >
                3D Overview
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('anatomy')}
                className="hover:text-[#F4F4F1] transition-colors cursor-pointer"
              >
                Exploded Anatomy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('collection')}
                className="hover:text-[#F4F4F1] transition-colors cursor-pointer"
              >
                Collection
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('sizing')}
                className="hover:text-[#F4F4F1] transition-colors cursor-pointer"
              >
                Sizing & Fit
              </button>
            </li>
          </ul>
        </div>

        <div className="md:col-span-4">
          <h3 className="text-xs font-semibold text-[#F4F4F1]">Release Dispatch</h3>
          <p className="mt-3 text-sm text-[#B5B5AE]">
            Receive quiet notices when new colorways and resole batches open.
          </p>
          <form onSubmit={handleSubscribe} noValidate className="mt-4 flex gap-2">
            <label htmlFor="footer-email" className="sr-only">
              Email address
            </label>
            <input
              id="footer-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (status !== 'idle') setStatus('idle');
              }}
              placeholder="name@example.com"
              className="flex-1 rounded-md border border-white/20 bg-white/10 px-3 py-2 text-sm text-[#F4F4F1] placeholder:text-[#8E8E86]"
            />
            <button
              type="submit"
              className="rounded-md bg-[#F4F4F1] px-4 py-2 text-xs font-semibold text-[#141413] hover:bg-[#EAEAE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Join
            </button>
          </form>
          {status === 'error' && (
            <p className="mt-2 text-xs text-[#E88373]">Enter a valid email address.</p>
          )}
          {status === 'subscribed' && (
            <p className="mt-2 text-xs text-[#D6D6D0]">You are on the list for future drops.</p>
          )}
        </div>
      </div>
    </footer>
  );
}
