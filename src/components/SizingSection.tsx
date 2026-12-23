import { useState } from 'react';
import { SIZE_CHART } from '../data/catalog';
import { recommendSizeByCm } from '../utils/store';

export function SizingSection() {
  const [footCm, setFootCm] = useState('27.0');
  const parsed = Number.parseFloat(footCm);
  const recommended = recommendSizeByCm(parsed);

  return (
    <section
      id="sizing"
      className="relative z-20 border-t border-[rgba(20,20,19,0.09)] bg-[#EAEAE6] py-20 md:py-28"
    >
      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-16 px-6 md:px-10 lg:grid-cols-12">
        {/* Left: Craftsmanship Principles & Fit Finder */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-12">
          <div>
            <p className="mb-2 text-xs font-medium text-[#5A5A55]">
              Materials & Fit Guidance
            </p>
            <h2 className="display-font text-3xl font-semibold tracking-tight text-[#141413] md:text-4xl">
              Dialed to your true stride length
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#5A5A55]">
              Every Solen silhouette is built on the same anatomical running last with generous forefoot splay and a locked heel cup. Enter your bare foot length to find your recommended size.
            </p>

            {/* Interactive Foot Length Calculator */}
            <div className="mt-8 rounded-lg border border-[rgba(20,20,19,0.1)] bg-[#F4F4F1] p-6">
              <label htmlFor="foot-length-input" className="block text-xs font-semibold text-[#141413]">
                Foot Length (cm)
              </label>
              <div className="mt-3 flex items-center gap-4">
                <input
                  id="foot-length-input"
                  type="number"
                  min={23}
                  max={32}
                  step={0.5}
                  value={footCm}
                  onChange={(e) => setFootCm(e.target.value)}
                  className="mono-font w-28 rounded-md border border-[rgba(20,20,19,0.18)] bg-[#FFFFFF] px-3 py-2 text-sm text-[#141413]"
                />
                <input
                  type="range"
                  aria-label="Adjust foot length in centimeters"
                  min={24}
                  max={30.5}
                  step={0.5}
                  value={Number.isFinite(parsed) ? Math.min(30.5, Math.max(24, parsed)) : 27}
                  onChange={(e) => setFootCm(e.target.value)}
                  className="studio-slider flex-1"
                />
              </div>

              <div className="mt-5 flex items-baseline justify-between border-t border-[rgba(20,20,19,0.09)] pt-4">
                <span className="text-xs text-[#5A5A55]">Recommended Fit</span>
                {recommended ? (
                  <span data-testid="recommended-size" className="mono-font text-sm font-medium text-[#141413]">
                    US {recommended.us} · EU {recommended.eu} · UK {recommended.uk}
                  </span>
                ) : (
                  <span className="text-xs font-medium text-[#C8412B]">
                    Enter a measurement between 23 and 33 cm
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 3 Quiet Craftsmanship Commitments */}
          <div className="grid grid-cols-1 gap-6 border-t border-[rgba(20,20,19,0.12)] pt-8 sm:grid-cols-3 lg:grid-cols-1 lg:gap-5">
            <div>
              <h3 className="text-sm font-semibold text-[#141413]">74% Recycled Upper Yarn</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#5A5A55]">
                Spun from post-consumer ocean-bound filament into a breathable, seam-free knit shell.
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#141413]">Resoleable Outsole Program</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#5A5A55]">
                High-wear heel and forefoot gum pads can be swapped at our studio once tread wears down.
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#141413]">60-Day Road Trial</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#5A5A55]">
                Log real miles outdoors. Free exchanges or returns within sixty days of delivery.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Clean Conversion Table */}
        <div className="lg:col-span-7">
          <div className="overflow-x-auto rounded-lg border border-[rgba(20,20,19,0.1)] bg-[#F4F4F1]">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[rgba(20,20,19,0.1)] text-xs font-semibold text-[#5A5A55]">
                  <th className="px-5 py-3.5">US</th>
                  <th className="px-5 py-3.5">EU</th>
                  <th className="px-5 py-3.5">UK</th>
                  <th className="px-5 py-3.5 text-right">Length (cm)</th>
                </tr>
              </thead>
              <tbody className="mono-font text-xs">
                {SIZE_CHART.map((row) => {
                  const isMatch = recommended?.us === row.us;
                  return (
                    <tr
                      key={row.us}
                      className={`border-b border-[rgba(20,20,19,0.06)] last:border-b-0 transition-colors ${
                        isMatch ? 'bg-[#141413] text-[#F4F4F1]' : 'text-[#141413] hover:bg-[#EAEAE6]'
                      }`}
                    >
                      <td className="px-5 py-3 font-medium">{row.us}</td>
                      <td className="px-5 py-3">{row.eu}</td>
                      <td className="px-5 py-3">{row.uk}</td>
                      <td className="px-5 py-3 text-right">{row.cm.toFixed(1)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
