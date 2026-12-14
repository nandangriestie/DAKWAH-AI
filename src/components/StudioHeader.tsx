import React from 'react';
import { Check, Download, Film } from 'lucide-react';

export type WizardStep = 1 | 2 | 3 | 4;

export interface StepItem {
  step: WizardStep;
  shortLabel: string;
  label: string;
}

export const WIZARD_STEPS: StepItem[] = [
  { step: 1, shortLabel: '1. Audio', label: '1. Audio & Mood' },
  { step: 2, shortLabel: '2. Storyboard', label: '2. Storyboard AI' },
  { step: 3, shortLabel: '3. Visual', label: '3. Visual & Pratinjau' },
  { step: 4, shortLabel: '4. Ekspor', label: '4. Ekspor Video' },
];

interface StudioHeaderProps {
  currentStep: WizardStep;
  onSelectStep: (step: WizardStep) => void;
  latestVideoUrl: string | null;
  latestVideoFilename: string;
  isRendering: boolean;
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  currentStep,
  onSelectStep,
  latestVideoUrl,
  latestVideoFilename,
  isRendering,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0A0B0E]/95 backdrop-blur-md">
      {/* Main 3-Zone Top Bar */}
      <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-8">
        {/* Zone 1: Single-line wordmark */}
        <button
          type="button"
          onClick={() => onSelectStep(1)}
          className="font-display text-lg font-semibold tracking-tight text-[#F4EFE6] whitespace-nowrap shrink-0 transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A853] sm:text-xl"
        >
          Dakwah Comic Studio
        </button>

        {/* Zone 2: Desktop 4-Stage Pipeline Navigation */}
        <nav aria-label="Tahap pembuatan video" className="hidden md:flex items-center gap-6">
          {WIZARD_STEPS.map((item) => {
            const isActive = currentStep === item.step;
            const isCompleted = currentStep > item.step;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => onSelectStep(item.step)}
                aria-current={isActive ? 'step' : undefined}
                className={`relative inline-flex items-center gap-1.5 py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4A853] ${
                  isActive
                    ? 'text-[#F4EFE6]'
                    : isCompleted
                      ? 'text-[#C8B07B] hover:text-[#F4EFE6]'
                      : 'text-[#8B867D] hover:text-[#F4EFE6]'
                }`}
              >
                {isCompleted && <Check className="h-3.5 w-3.5 text-[#D4A853]" aria-hidden="true" />}
                <span>{item.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[13px] h-[2px] bg-[#D4A853]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          {currentStep === 4 && latestVideoUrl ? (
            <a
              href={latestVideoUrl}
              download={latestVideoFilename}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4A853] px-3.5 py-2 text-xs font-semibold text-[#0A0B0E] whitespace-nowrap shrink-0 transition-colors hover:bg-[#E2B968] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A853]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh Video</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => onSelectStep(4)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4A853] px-3.5 py-2 text-xs font-semibold text-[#0A0B0E] whitespace-nowrap shrink-0 transition-colors hover:bg-[#E2B968] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4A853]"
            >
              <Film className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isRendering ? 'Lihat Ekspor' : 'Ke Ekspor Video'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact Mobile 4-Step Strip (visible only below md, zero horizontal overflow) */}
      <nav
        aria-label="Tahap pembuatan video mobile"
        className="grid grid-cols-4 border-t border-white/[0.06] md:hidden"
      >
        {WIZARD_STEPS.map((item) => {
          const isActive = currentStep === item.step;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => onSelectStep(item.step)}
              aria-current={isActive ? 'step' : undefined}
              className={`py-2 text-center text-[11px] font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? 'border-b-2 border-[#D4A853] text-[#F4EFE6]'
                  : 'text-[#8B867D] hover:text-[#F4EFE6]'
              }`}
            >
              {item.shortLabel}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
