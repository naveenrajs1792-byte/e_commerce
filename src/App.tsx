import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { ANATOMY_CALLOUTS, COLORWAYS, COLORWAY_MAP, PRODUCTS } from './data/catalog';
import type {
  CartItem,
  OrderReceipt,
  Product,
  ShoeCategory,
  SizeUnit,
  SortOption,
} from './types/footwear';
import { CHAPTER_RANGES, getScrollChoreography } from './utils/scrollMath';
import {
  addItemToCart,
  calculateCartTotals,
  formatCurrency,
  formatShoeSize,
  removeCartItem,
  updateCartItemQuantity,
} from './utils/store';
import { Header } from './components/Header';
import { SneakerStage } from './components/SneakerStage';
import { StudioDock } from './components/StudioDock';
import { CollectionSection } from './components/CollectionSection';
import { SizingSection } from './components/SizingSection';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';

const CART_STORAGE_KEY = 'solen_cart_v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [inRunway, setInRunway] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const [activeColorwayId, setActiveColorwayId] = useState<string>('chalk-vermilion');
  const [manualExplode, setManualExplode] = useState<number>(0);
  const [isOrbitRotated, setIsOrbitRotated] = useState<boolean>(false);
  const [resetSignal, setResetSignal] = useState<number>(0);

  // Flagship quick configurator state (Chapter 4)
  const [configSize, setConfigSize] = useState<number>(9.5);
  const [configSizeUnit, setConfigSizeUnit] = useState<SizeUnit>('US');

  // Collection filters & modal state
  const [activeCategory, setActiveCategory] = useState<ShoeCategory>('all');
  const [sortOption, setSortOption] = useState<SortOption>('featured');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Shopping bag state (persisted in localStorage)
  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<OrderReceipt | null>(null);

  const flagshipProduct = PRODUCTS[0];
  const activeColorway = COLORWAY_MAP[activeColorwayId] ?? COLORWAYS[0];
  const totals = useMemo(() => calculateCartTotals(cart), [cart]);

  const choreography = useMemo(
    () => getScrollChoreography(scrollProgress, manualExplode),
    [scrollProgress, manualExplode],
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  // Measure scroll progress through the sticky 3D showcase runway
  useEffect(() => {
    let ticking = false;

    const updateScroll = () => {
      const runway = runwayRef.current;
      if (!runway) return;

      const rect = runway.getBoundingClientRect();
      const maxScroll = Math.max(1, runway.offsetHeight - window.innerHeight);
      const raw = -rect.top / maxScroll;
      const clamped = Math.max(0, Math.min(1, raw));

      setScrollProgress(clamped);
      // Show floating bottom dock while the 3D showcase fills most of the viewport
      setInRunway(rect.bottom > window.innerHeight * 0.45);
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  // Keyboard shortcut H to toggle StudioDock visibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const jumpToScrollProgress = useCallback((targetProgress: number) => {
    const runway = runwayRef.current;
    if (!runway) return;
    const maxScroll = Math.max(0, runway.offsetHeight - window.innerHeight);
    const targetY = runway.offsetTop + maxScroll * Math.max(0, Math.min(1, targetProgress));
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  }, []);

  const handleNavigate = useCallback(
    (sectionId: string) => {
      if (sectionId === 'overview') {
        setManualExplode(0);
        jumpToScrollProgress(0);
        return;
      }
      if (sectionId === 'anatomy') {
        jumpToScrollProgress(0.5);
        return;
      }
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [jumpToScrollProgress],
  );

  const handleAddToCart = useCallback(
    (product: Product, colorwayId: string, usSize: number) => {
      const cw = COLORWAY_MAP[colorwayId] ?? COLORWAYS[0];
      setCart((prev) =>
        addItemToCart(prev, {
          productId: product.id,
          productName: product.name,
          imageUrl: product.imageUrl,
          mirrorImage: product.mirrorImage,
          colorwayId: cw.id,
          colorwayName: cw.name,
          colorwaySwatchHex: cw.swatchHex,
          usSize,
          price: product.price,
          quantity: 1,
        }),
      );
      setIsCartOpen(true);
    },
    [],
  );

  const handleQuickAdd = useCallback(
    (product: Product) => {
      const defaultSize = product.availableUsSizes.includes(9.5)
        ? 9.5
        : product.availableUsSizes[0];
      handleAddToCart(product, product.defaultColorwayId, defaultSize);
    },
    [handleAddToCart],
  );

  const handleLoadIn3D = useCallback(
    (colorwayId: string) => {
      setActiveColorwayId(colorwayId);
      setManualExplode(0);
      setResetSignal((n) => n + 1);
      jumpToScrollProgress(0.0);
    },
    [jumpToScrollProgress],
  );

  const handleCompleteOrder = useCallback((receipt: OrderReceipt) => {
    setLastReceipt(receipt);
    setCart([]);
  }, []);

  const chapterIdx = choreography.chapterIndex;

  return (
    <div
      className="min-h-screen bg-[#F4F4F1] text-[#141413]"
      data-chapter={choreography.chapterId}
      data-explode={Math.round(choreography.explodeFactor * 100)}
    >
      <Header
        cartCount={totals.itemCount}
        onOpenCart={() => setIsCartOpen(true)}
        onNavigate={handleNavigate}
      />

      <main>
        {/* === 3D SCROLL-CHOREOGRAPHED RUNWAY === */}
        <section
          id="overview"
          ref={runwayRef}
          aria-label="3D interactive sneaker showcase"
          className="relative h-[430vh] w-full bg-[#EAEAE6]"
        >
          {/* Sticky Full-Viewport 3D Stage */}
          <div className="sticky top-0 h-screen w-full overflow-hidden">
            {/* Three.js Canvas Layer */}
            <SneakerStage
              scrollProgress={scrollProgress}
              colorway={activeColorway}
              manualExplode={manualExplode}
              resetSignal={resetSignal}
              fallbackImageUrl={flagshipProduct.imageUrl}
              onUserOrbitChange={setIsOrbitRotated}
            />

            {/* Right-edge Minimal Vertical Progress Hairline */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-5 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex"
            >
              {CHAPTER_RANGES.map((ch, idx) => (
                <div
                  key={ch.id}
                  className={`w-[2px] transition-all duration-300 ${
                    idx === chapterIdx
                      ? 'h-8 bg-[#141413]'
                      : 'h-4 bg-[rgba(20,20,19,0.2)]'
                  }`}
                />
              ))}
            </div>

            {/* Chapter Narrative Overlay Container (Left Column — Unobstructed Center/Right) */}
            <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-[1360px] items-end px-6 pb-40 pt-20 md:items-center md:px-10 md:pb-24">
              <div className="relative w-full max-w-[440px]">
                {/* CHAPTER 0: HERO */}
                <div
                  className={`transition-all duration-500 ease-out ${
                    chapterIdx === 0
                      ? 'pointer-events-auto opacity-100 translate-y-0'
                      : 'pointer-events-none absolute inset-x-0 top-0 opacity-0 -translate-y-4'
                  }`}
                >
                  <p className="mb-3 text-xs font-medium text-[#5A5A55]">
                    Solen Stride · Road Trainer · {formatCurrency(flagshipProduct.price)}
                  </p>
                  <h1 className="display-font text-4xl font-semibold leading-[1.06] tracking-[-0.025em] text-[#141413] md:text-[56px]">
                    Engineered for natural momentum
                  </h1>
                  <p className="mt-5 max-w-md text-sm leading-relaxed text-[#5A5A55] md:text-base">
                    Scroll to disassemble every architectural layer—from the mono-knit shell to the curved carbon propulsion shank.
                  </p>

                  {/* Colorway Swatches */}
                  <div className="mt-6 flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      {COLORWAYS.map((cw) => {
                        const active = cw.id === activeColorwayId;
                        return (
                          <button
                            key={cw.id}
                            type="button"
                            onClick={() => setActiveColorwayId(cw.id)}
                            aria-label={`Select hero finish ${cw.name}`}
                            aria-pressed={active}
                            className={`h-7 w-7 rounded-full border-2 p-0.5 transition-transform cursor-pointer ${
                              active ? 'border-[#141413] scale-105' : 'border-transparent hover:scale-105'
                            }`}
                          >
                            <span
                              className="block h-full w-full rounded-full border border-[rgba(20,20,19,0.25)]"
                              style={{ backgroundColor: cw.swatchHex }}
                            />
                          </button>
                        );
                      })}
                    </div>
                    <span className="text-xs font-medium text-[#5A5A55]">
                      {activeColorway.name}
                    </span>
                  </div>

                  {/* Primary & Secondary Actions */}
                  <div className="mt-7 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => jumpToScrollProgress(1.0)}
                      className="inline-flex items-center gap-2 rounded-md bg-[#141413] px-5 py-3 text-sm font-medium text-[#F4F4F1] transition-colors hover:bg-[#C8412B] whitespace-nowrap cursor-pointer"
                    >
                      <span>Configure & Buy</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => jumpToScrollProgress(0.5)}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#141413] underline-offset-4 hover:underline whitespace-nowrap cursor-pointer"
                    >
                      <span>Explore anatomy</span>
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* CHAPTER 1: KINETIC PROFILE */}
                <div
                  className={`transition-all duration-500 ease-out ${
                    chapterIdx === 1
                      ? 'pointer-events-auto opacity-100 translate-y-0'
                      : 'pointer-events-none absolute inset-x-0 top-0 opacity-0 translate-y-4'
                  }`}
                >
                  <p className="mb-3 text-xs font-medium text-[#5A5A55]">
                    01. Silhouette & Rocker Geometry
                  </p>
                  <h2 className="display-font text-3xl font-semibold leading-tight tracking-tight text-[#141413] md:text-4xl">
                    Built on an eight-millimeter rolling drop
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-[#5A5A55] md:text-base">
                    A sculpted rear bevel softens heel impact while the lifted forefoot curve transitions effortlessly through push-off—no stiff break-in miles required.
                  </p>

                  <dl className="mt-8 grid grid-cols-3 gap-6 border-t border-[rgba(20,20,19,0.14)] pt-5">
                    <div>
                      <dt className="text-[11px] text-[#767670]">Weight</dt>
                      <dd className="mono-font mt-1 text-lg font-medium text-[#141413]">188 g</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[#767670]">Heel Drop</dt>
                      <dd className="mono-font mt-1 text-lg font-medium text-[#141413]">8 mm</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[#767670]">Stack</dt>
                      <dd className="mono-font mt-1 text-lg font-medium text-[#141413]">34 mm</dd>
                    </div>
                  </dl>
                </div>

                {/* CHAPTER 2: EXPLODED ANATOMY */}
                <div
                  className={`transition-all duration-500 ease-out ${
                    chapterIdx === 2
                      ? 'pointer-events-auto opacity-100 translate-y-0'
                      : 'pointer-events-none absolute inset-x-0 top-0 opacity-0 translate-y-4'
                  }`}
                >
                  <p className="mb-2 text-xs font-medium text-[#5A5A55]">
                    02. Exploded Anatomy
                  </p>
                  <h2 className="display-font text-3xl font-semibold leading-tight tracking-tight text-[#141413] md:text-4xl">
                    Five distinct engineering strata
                  </h2>

                  <div className="mt-5 space-y-3 border-t border-[rgba(20,20,19,0.14)] pt-4">
                    {ANATOMY_CALLOUTS.map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-xs font-semibold text-[#141413]">
                            {item.label} — {item.title}
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#5A5A55] hidden sm:block">
                            {item.detail}
                          </p>
                        </div>
                        <span className="mono-font text-[11px] font-medium text-[#767670] shrink-0">
                          {item.metric}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* CHAPTER 3: OUTSOLE & MATERIALS */}
                <div
                  className={`transition-all duration-500 ease-out ${
                    chapterIdx === 3
                      ? 'pointer-events-auto opacity-100 translate-y-0'
                      : 'pointer-events-none absolute inset-x-0 top-0 opacity-0 translate-y-4'
                  }`}
                >
                  <p className="mb-3 text-xs font-medium text-[#5A5A55]">
                    03. Outsole & Material Finish
                  </p>
                  <h2 className="display-font text-3xl font-semibold leading-tight tracking-tight text-[#141413] md:text-4xl">
                    Zoned gum grip over a carbon fork
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-[#5A5A55] md:text-base">
                    Directional lugs line the heel and forefoot impact planes while a recessed midfoot cutout reduces dead rubber weight across wet urban pavement.
                  </p>

                  <div className="mt-6">
                    <p className="mb-2.5 text-xs font-semibold text-[#141413]">
                      Test Material Finish
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {COLORWAYS.map((cw) => {
                        const active = cw.id === activeColorwayId;
                        return (
                          <button
                            key={cw.id}
                            type="button"
                            onClick={() => setActiveColorwayId(cw.id)}
                            aria-pressed={active}
                            className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                              active
                                ? 'border-[#141413] bg-[#141413] text-[#F4F4F1]'
                                : 'border-[rgba(20,20,19,0.16)] bg-[#F4F4F1] text-[#141413] hover:border-[#141413]'
                            }`}
                          >
                            <span
                              className="h-3 w-3 rounded-full border border-[rgba(20,20,19,0.25)]"
                              style={{ backgroundColor: cw.swatchHex }}
                            />
                            <span>{cw.shortName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* CHAPTER 4: CONFIGURE & ADD TO BAG */}
                <div
                  className={`transition-all duration-500 ease-out ${
                    chapterIdx === 4
                      ? 'pointer-events-auto opacity-100 translate-y-0'
                      : 'pointer-events-none absolute inset-x-0 top-0 opacity-0 translate-y-4'
                  }`}
                >
                  <div
                    className="rounded-lg border border-[rgba(20,20,19,0.1)] p-6 shadow-sm"
                    style={{ backgroundColor: 'rgba(244, 244, 241, 0.96)' }}
                  >
                    <p className="text-xs text-[#5A5A55]">
                      Solen Stride · {activeColorway.name}
                    </p>
                    <div className="mt-1 flex items-baseline justify-between">
                      <h2 className="display-font text-2xl font-semibold text-[#141413]">
                        Configure your pair
                      </h2>
                      <span className="mono-font text-base font-medium text-[#141413]">
                        {formatCurrency(flagshipProduct.price)}
                      </span>
                    </div>

                    {/* Swatches */}
                    <div className="mt-4 flex items-center gap-2">
                      {COLORWAYS.map((cw) => {
                        const active = cw.id === activeColorwayId;
                        return (
                          <button
                            key={cw.id}
                            type="button"
                            onClick={() => setActiveColorwayId(cw.id)}
                            aria-label={`Configure finish ${cw.name}`}
                            aria-pressed={active}
                            className={`h-7 w-7 rounded-full border-2 p-0.5 cursor-pointer ${
                              active ? 'border-[#141413]' : 'border-transparent'
                            }`}
                          >
                            <span
                              className="block h-full w-full rounded-full border border-[rgba(20,20,19,0.2)]"
                              style={{ backgroundColor: cw.swatchHex }}
                            />
                          </button>
                        );
                      })}
                    </div>

                    {/* Size Picker */}
                    <div className="mt-4">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#141413]">Select Size</span>
                        <div className="inline-flex rounded bg-[#E7E6E1] p-0.5 text-[11px]">
                          {(['US', 'EU', 'UK'] as SizeUnit[]).map((u) => (
                            <button
                              key={u}
                              type="button"
                              onClick={() => setConfigSizeUnit(u)}
                              className={`rounded px-2 py-0.5 font-medium cursor-pointer ${
                                configSizeUnit === u ? 'bg-[#FFFFFF] text-[#141413]' : 'text-[#5A5A55]'
                              }`}
                            >
                              {u}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11].map((us) => (
                          <button
                            key={us}
                            type="button"
                            onClick={() => setConfigSize(us)}
                            aria-pressed={configSize === us}
                            className={`mono-font rounded border py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                              configSize === us
                                ? 'border-[#141413] bg-[#141413] text-[#F4F4F1]'
                                : 'border-[rgba(20,20,19,0.14)] bg-[#FFFFFF] text-[#141413] hover:border-[#141413]'
                            }`}
                          >
                            {formatShoeSize(us, configSizeUnit).replace(`${configSizeUnit} `, '')}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          handleAddToCart(flagshipProduct, activeColorwayId, configSize)
                        }
                        className="flex-1 rounded-md bg-[#141413] px-4 py-3 text-sm font-medium text-[#F4F4F1] hover:bg-[#C8412B] transition-colors cursor-pointer"
                      >
                        Add to Bag
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNavigate('collection')}
                        className="rounded-md border border-[rgba(20,20,19,0.16)] bg-[#FFFFFF] px-3.5 py-3 text-xs font-medium text-[#141413] hover:bg-[#EAEAE6] whitespace-nowrap cursor-pointer"
                      >
                        All Models
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Collapsible Bottom Control Dock */}
            <StudioDock
              visible={inRunway}
              collapsed={dockCollapsed}
              activeChapterIndex={chapterIdx}
              colorways={COLORWAYS}
              activeColorwayId={activeColorwayId}
              manualExplode={manualExplode}
              isOrbitRotated={isOrbitRotated}
              onToggleCollapse={() => setDockCollapsed((c) => !c)}
              onJumpToChapter={jumpToScrollProgress}
              onSelectColorway={setActiveColorwayId}
              onManualExplodeChange={setManualExplode}
              onResetView={() => setResetSignal((n) => n + 1)}
            />
          </div>
        </section>

        {/* === FEATURED COLLECTION GRID === */}
        <CollectionSection
          products={PRODUCTS}
          activeCategory={activeCategory}
          sortOption={sortOption}
          onCategoryChange={setActiveCategory}
          onSortChange={setSortOption}
          onSelectProduct={setSelectedProduct}
          onQuickAdd={handleQuickAdd}
        />

        {/* === SIZING & CRAFTSMANSHIP === */}
        <SizingSection />
      </main>

      <Footer onNavigate={handleNavigate} />

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onLoadIn3D={handleLoadIn3D}
      />

      {/* Slide-Over Cart & Checkout Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={(id, qty) => setCart((prev) => updateCartItemQuantity(prev, id, qty))}
        onRemoveItem={(id) => setCart((prev) => removeCartItem(prev, id))}
        onCompleteOrder={handleCompleteOrder}
        lastReceipt={lastReceipt}
        onClearReceipt={() => setLastReceipt(null)}
      />
    </div>
  );
}
