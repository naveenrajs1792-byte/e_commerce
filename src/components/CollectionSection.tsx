import { ArrowUpRight } from 'lucide-react';
import { COLORWAY_MAP } from '../data/catalog';
import type { Product, ShoeCategory, SortOption } from '../types/footwear';
import { filterAndSortProducts, formatCurrency } from '../utils/store';
import { ProductImage } from './ProductImage';

interface CollectionSectionProps {
  products: Product[];
  activeCategory: ShoeCategory;
  sortOption: SortOption;
  onCategoryChange: (cat: ShoeCategory) => void;
  onSortChange: (sort: SortOption) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

const CATEGORIES: Array<{ id: ShoeCategory; label: string }> = [
  { id: 'all', label: 'All Models' },
  { id: 'road', label: 'Road' },
  { id: 'trail', label: 'Trail' },
  { id: 'recovery', label: 'Recovery' },
];

export function CollectionSection({
  products,
  activeCategory,
  sortOption,
  onCategoryChange,
  onSortChange,
  onSelectProduct,
  onQuickAdd,
}: CollectionSectionProps) {
  const visible = filterAndSortProducts(products, activeCategory, sortOption);

  return (
    <section
      id="collection"
      className="relative z-20 border-t border-[rgba(20,20,19,0.09)] bg-[#F4F4F1] py-20 md:py-28"
    >
      <div className="mx-auto max-w-[1360px] px-6 md:px-10">
        {/* Section Heading & Controls */}
        <div className="mb-12 flex flex-col gap-6 border-b border-[rgba(20,20,19,0.09)] pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-2 text-xs font-medium text-[#5A5A55]">
              Season Archive · Four Silhouettes
            </p>
            <h2 className="display-font text-3xl font-semibold tracking-tight text-[#141413] md:text-4xl">
              The Footwear Collection
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Segmented Category Filter */}
            <div
              role="tablist"
              aria-label="Filter footwear by category"
              className="inline-flex items-center gap-1 rounded-md bg-[#E7E6E1] p-1"
            >
              {CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onCategoryChange(cat.id)}
                    className={`rounded px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#FFFFFF] text-[#141413] shadow-xs'
                        : 'text-[#5A5A55] hover:text-[#141413]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Sort Select */}
            <div className="flex items-center gap-2">
              <label htmlFor="collection-sort" className="text-xs font-medium text-[#5A5A55] whitespace-nowrap">
                Sort
              </label>
              <select
                id="collection-sort"
                value={sortOption}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
                className="rounded-md border border-[rgba(20,20,19,0.14)] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#141413] cursor-pointer"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="weight-asc">Lightest First</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {visible.length === 0 ? (
          <div className="rounded-lg border border-[rgba(20,20,19,0.09)] bg-[#FFFFFF] py-16 text-center">
            <p className="text-sm text-[#5A5A55]">No footwear matches this filter.</p>
            <button
              type="button"
              onClick={() => onCategoryChange('all')}
              className="mt-4 rounded-md bg-[#141413] px-4 py-2 text-xs font-medium text-[#F4F4F1] hover:bg-[#2A2A27] cursor-pointer"
            >
              Show All Models
            </button>
          </div>
        ) : (
          <div
            data-testid="collection-grid"
            className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4"
          >
            {visible.map((product) => {
              const defaultColor = COLORWAY_MAP[product.defaultColorwayId];
              return (
                <article
                  key={product.id}
                  data-testid={`product-card-${product.id}`}
                  className="group flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div>
                    {/* Product Image */}
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      aria-label={`Inspect ${product.name} details`}
                      className="relative mb-4 block aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#EAEAE6] text-left cursor-pointer"
                    >
                      <ProductImage
                        src={product.imageUrl}
                        alt={`${product.name} — ${defaultColor?.name ?? ''}`}
                        mirror={product.mirrorImage}
                        title={product.name}
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
                      />
                    </button>

                    {/* Clean Unboxed Metadata */}
                    <div className="mb-1 flex items-center gap-2 text-xs text-[#5A5A55]">
                      <span>{product.categoryLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{product.releaseTag}</span>
                      {product.limitedRun && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[#C8412B]">Limited Run</span>
                        </>
                      )}
                    </div>

                    {/* Title + Price row aligned on baseline */}
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="display-font text-lg font-semibold text-[#141413]">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-left hover:underline underline-offset-4 cursor-pointer"
                        >
                          {product.name}
                        </button>
                      </h3>
                      <span className="mono-font text-sm font-medium text-[#141413] shrink-0">
                        {formatCurrency(product.price)}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#5A5A55]">
                      {product.summary}
                    </p>
                  </div>

                  {/* Bottom Spec & Actions Row */}
                  <div className="mt-5 flex items-center justify-between border-t border-[rgba(20,20,19,0.09)] pt-4">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5" aria-label={`Available colorways for ${product.name}`}>
                        {product.availableColorways.map((cid) => {
                          const c = COLORWAY_MAP[cid];
                          if (!c) return null;
                          return (
                            <span
                              key={cid}
                              title={c.name}
                              className="h-3 w-3 rounded-full border border-[rgba(20,20,19,0.2)]"
                              style={{ backgroundColor: c.swatchHex }}
                            />
                          );
                        })}
                      </div>
                      <span className="mono-font text-xs text-[#767670]">
                        {product.specs.weightGrams} g
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onQuickAdd(product)}
                        className="text-xs font-semibold text-[#141413] hover:text-[#C8412B] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Quick Add
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        aria-label={`View details for ${product.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[rgba(20,20,19,0.12)] text-[#141413] transition-colors hover:bg-[#141413] hover:text-[#F4F4F1] cursor-pointer"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
