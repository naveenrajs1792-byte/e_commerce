import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import type { ColorwayMaterialPalette } from '../types/footwear';
import { CHAPTER_RANGES } from '../utils/scrollMath';

interface StudioDockProps {
  visible: boolean;
  collapsed: boolean;
  activeChapterIndex: number;
  colorways: ColorwayMaterialPalette[];
  activeColorwayId: string;
  manualExplode: number;
  isOrbitRotated: boolean;
  onToggleCollapse: () => void;
  onJumpToChapter: (scrollTarget: number) => void;
  onSelectColorway: (colorwayId: string) => void;
  onManualExplodeChange: (value: number) => void;
  onResetView: () => void;
}

export function StudioDock({
  visible,
  collapsed,
  activeChapterIndex,
  colorways,
  activeColorwayId,
  manualExplode,
  isOrbitRotated,
  onToggleCollapse,
  onJumpToChapter,
  onSelectColorway,
  onManualExplodeChange,
  onResetView,
}: StudioDockProps) {
  if (!visible) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-4 left-1/2 z-30 flex w-[min(900px,calc(100vw-24px))] flex-col items-center transition-transform duration-300"
      style={{
        transform: collapsed
          ? 'translate(-50%, calc(100% - 34px))'
          : 'translate(-50%, 0)',
      }}
    >
      {/* Collapse / Expand toggle tab */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Show 3D studio controls' : 'Hide 3D studio controls'}
        className="pointer-events-auto mb-1 inline-flex items-center gap-1.5 rounded-t-md border border-b-0 border-[rgba(20,20,19,0.12)] px-3 py-1 text-[11px] font-medium text-[#5A5A55] transition-colors hover:text-[#141413] cursor-pointer"
        style={{ backgroundColor: 'rgba(244, 244, 241, 0.96)' }}
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3 w-3" aria-hidden="true" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3 w-3" aria-hidden="true" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {/* Main Dock Strip */}
      <div
        className="pointer-events-auto flex w-full flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[rgba(20,20,19,0.12)] px-3 py-2 shadow-sm sm:gap-4 sm:px-4 sm:py-2.5"
        style={{ backgroundColor: 'rgba(255, 255, 255, 0.96)' }}
      >
        {/* Chapter Quick Jump Tabs */}
        <div
          role="navigation"
          aria-label="3D Showcase chapters"
          className="flex items-center gap-0.5 sm:gap-1"
        >
          {CHAPTER_RANGES.map((ch, idx) => {
            const active = idx === activeChapterIndex;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onJumpToChapter(ch.scrollTarget)}
                aria-current={active ? 'step' : undefined}
                className={`rounded px-2 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer sm:px-2.5 sm:text-xs ${
                  active
                    ? 'bg-[#141413] text-[#F4F4F1]'
                    : 'text-[#5A5A55] hover:bg-[#EAEAE6] hover:text-[#141413]'
                }`}
              >
                {ch.label}
              </button>
            );
          })}
        </div>

        {/* Explode Slider + Swatches + Reset */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="hidden sm:flex items-center gap-2.5">
            <label
              htmlFor="dock-explode-slider"
              className="text-[11px] font-medium text-[#5A5A55] whitespace-nowrap"
            >
              Layers
            </label>
            <input
              id="dock-explode-slider"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={manualExplode}
              onChange={(e) => onManualExplodeChange(Number.parseFloat(e.target.value))}
              className="studio-slider w-20"
            />
          </div>

          <div className="flex items-center gap-1.5" role="group" aria-label="Shoe finish colorways">
            {colorways.map((cw) => {
              const active = cw.id === activeColorwayId;
              return (
                <button
                  key={cw.id}
                  type="button"
                  onClick={() => onSelectColorway(cw.id)}
                  aria-label={`Finish ${cw.name}`}
                  aria-pressed={active}
                  title={cw.name}
                  className={`h-5 w-5 rounded-full border-2 p-[1px] transition-transform cursor-pointer ${
                    active ? 'border-[#141413] scale-110' : 'border-transparent hover:scale-105'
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

          {isOrbitRotated && (
            <button
              type="button"
              onClick={onResetView}
              aria-label="Reset 3D camera angle"
              className="inline-flex items-center gap-1 rounded border border-[rgba(20,20,19,0.14)] px-2 py-1 text-[11px] font-medium text-[#141413] hover:bg-[#EAEAE6] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
