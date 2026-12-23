import { useEffect, useState } from 'react';
import { X, Box } from 'lucide-react';
import { COLORWAY_MAP } from '../data/catalog';
import type { Product, SizeUnit } from '../types/footwear';
import { formatCurrency, formatShoeSize } from '../utils/store';
import { ProductImage } from './ProductImage';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, colorwayId: string, usSize: number) => void;
  onLoadIn3D: (colorwayId: string) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
  onLoadIn3D,
}: ProductDetailModalProps) {
  const [selectedColorwayId, setSelectedColorwayId] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<number>(9.5);
  const [sizeUnit, setSizeUnit] = useState<SizeUnit>('US');

  useEffect(() => {
    if (product) {
      setSelectedColorwayId(product.defaultColorwayId);
      setSelectedSize(product.availableUsSizes.includes(9.5) ? 9.5 : product.availableUsSizes[0]);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const activeColorway =
    COLORWAY_MAP[selectedColorwayId] ?? COLORWAY_MAP[product.defaultColorwayId];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-modal-title"
      onClick={onClose}
    >
      <div
        className="relative grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-lg bg-[#F4F4F1] shadow-xl md:grid-cols-2 md:overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-md border border-[rgba(20,20,19,0.12)] bg-[#F4F4F1] text-[#141413] hover:bg-[#141413] hover:text-[#F4F4F1] transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Left: Studio Media */}
        <div className="flex flex-col justify-between bg-[#EAEAE6] p-6">
          <div className="aspect-[4/3] w-full overflow-hidden rounded-md bg-[#EAEAE6]">
            <ProductImage
              src={product.imageUrl}
              alt={`${product.name} in ${activeColorway.name}`}
              mirror={product.mirrorImage}
              title={product.name}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[rgba(20,20,19,0.1)] pt-4 text-xs">
            <div>
              <span className="block text-[#767670]">Weight</span>
              <span className="mono-font font-medium text-[#141413]">
                {product.specs.weightGrams} g
              </span>
            </div>
            <div>
              <span className="block text-[#767670]">Heel Drop</span>
              <span className="mono-font font-medium text-[#141413]">
                {product.specs.dropMm} mm
              </span>
            </div>
            <div>
              <span className="block text-[#767670]">Stack Height</span>
              <span className="mono-font font-medium text-[#141413]">
                {product.specs.stackHeelMm} mm
              </span>
            </div>
            <div>
              <span className="block text-[#767670]">Surface</span>
              <span className="font-medium text-[#141413]">{product.specs.surface}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onLoadIn3D(activeColorway.id);
              onClose();
            }}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-md border border-[rgba(20,20,19,0.16)] bg-[#F4F4F1] px-4 py-2 text-xs font-medium text-[#141413] hover:bg-[#FFFFFF] transition-colors cursor-pointer"
          >
            <Box className="h-3.5 w-3.5" aria-hidden="true" />
            Preview finish in 3D studio
          </button>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="flex flex-col justify-between p-6 md:p-8">
          <div>
            <p className="text-xs text-[#5A5A55]">
              {product.categoryLabel} · {product.releaseTag}
              {product.limitedRun ? ' · Limited Run' : ''}
            </p>
            <h2
              id="pdp-modal-title"
              className="display-font mt-1 text-2xl font-semibold text-[#141413] md:text-3xl"
            >
              {product.name}
            </h2>
            <p className="mono-font mt-2 text-lg font-medium text-[#141413]">
              {formatCurrency(product.price)}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-[#5A5A55]">
              {product.description}
            </p>

            {/* Colorway Picker */}
            <div className="mt-6">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#141413]">Colorway</span>
                <span className="text-[#5A5A55]">{activeColorway.name}</span>
              </div>
              <div className="flex items-center gap-2.5">
                {product.availableColorways.map((cid) => {
                  const cw = COLORWAY_MAP[cid];
                  if (!cw) return null;
                  const active = cid === activeColorway.id;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setSelectedColorwayId(cid)}
                      aria-label={`Select colorway ${cw.name}`}
                      aria-pressed={active}
                      className={`h-8 w-8 rounded-full border-2 p-0.5 transition-transform cursor-pointer ${
                        active ? 'border-[#141413] scale-105' : 'border-transparent hover:scale-105'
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
            </div>

            {/* Size Picker */}
            <div className="mt-6">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#141413]">Size</span>
                <div className="inline-flex rounded bg-[#E7E6E1] p-0.5 text-[11px] font-medium">
                  {(['US', 'EU', 'UK'] as SizeUnit[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setSizeUnit(u)}
                      className={`rounded px-2 py-0.5 cursor-pointer ${
                        sizeUnit === u ? 'bg-[#FFFFFF] text-[#141413]' : 'text-[#5A5A55]'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {product.availableUsSizes.map((us) => {
                  const selected = selectedSize === us;
                  return (
                    <button
                      key={us}
                      type="button"
                      onClick={() => setSelectedSize(us)}
                      aria-pressed={selected}
                      className={`mono-font rounded-md border px-2 py-2 text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#141413] bg-[#141413] text-[#F4F4F1]'
                          : 'border-[rgba(20,20,19,0.14)] bg-[#FFFFFF] text-[#141413] hover:border-[#141413]'
                      }`}
                    >
                      {formatShoeSize(us, sizeUnit).replace(`${sizeUnit} `, '')}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-[rgba(20,20,19,0.09)] pt-5">
            <button
              type="button"
              onClick={() => {
                onAddToCart(product, activeColorway.id, selectedSize);
                onClose();
              }}
              className="w-full rounded-md bg-[#141413] px-6 py-3.5 text-sm font-medium text-[#F4F4F1] transition-colors hover:bg-[#C8412B] cursor-pointer"
            >
              Add to Bag — {formatCurrency(product.price)}
            </button>
            <p className="mt-2.5 text-center text-xs text-[#767670]">
              Free express shipping on orders over $180 · 60-day trial
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
