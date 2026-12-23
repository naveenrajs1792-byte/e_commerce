import { ShoppingBag } from 'lucide-react';

interface HeaderProps {
  cartCount: number;
  onOpenCart: () => void;
  onNavigate: (sectionId: string) => void;
}

export function Header({ cartCount, onOpenCart, onNavigate }: HeaderProps) {
  return (
    <header
      className="fixed top-0 left-0 right-0 z-40 h-16 border-b border-[rgba(20,20,19,0.09)]"
      style={{ backgroundColor: 'rgba(244, 244, 241, 0.94)' }}
    >
      <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-8 px-6 md:px-10">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#overview"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('overview');
          }}
          className="display-font text-xl font-bold tracking-[0.06em] text-[#141413] whitespace-nowrap shrink-0"
        >
          SOLEN
        </a>

        {/* Zone 2: 4 clean single-line text nav links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-8 text-sm font-medium text-[#5A5A55]">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('overview');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#141413] hover:underline underline-offset-4"
          >
            Overview
          </a>
          <a
            href="#anatomy"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('anatomy');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#141413] hover:underline underline-offset-4"
          >
            Anatomy
          </a>
          <a
            href="#collection"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('collection');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#141413] hover:underline underline-offset-4"
          >
            Collection
          </a>
          <a
            href="#sizing"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('sizing');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#141413] hover:underline underline-offset-4"
          >
            Sizing
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <button
          type="button"
          onClick={onOpenCart}
          aria-label={`Open shopping bag, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
          className="inline-flex items-center gap-2 rounded-md bg-[#141413] px-4 py-2 text-xs font-medium text-[#F4F4F1] transition-colors duration-150 hover:bg-[#2A2A27] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="tabular-nums">Bag ({cartCount})</span>
        </button>
      </div>
    </header>
  );
}
