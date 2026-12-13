'use client';

interface StepIndicatorProps {
  currentStep: 1 | 2 | 3;
  canGoToStep2: boolean;
  canGoToStep3: boolean;
  onSelectStep: (step: 1 | 2 | 3) => void;
}

const STEPS: { step: 1 | 2 | 3; label: string }[] = [
  { step: 1, label: 'Intake' },
  { step: 2, label: 'Risk & Focus' },
  { step: 3, label: 'Clinical Brief' },
];

export function StepIndicator({ currentStep, canGoToStep2, canGoToStep3, onSelectStep }: StepIndicatorProps) {
  return (
    <nav aria-label="Steps" className="no-print flex items-center gap-1">
      {STEPS.map((item) => {
        const isActive = currentStep === item.step;
        const isClickable =
          item.step === 1 ||
          (item.step === 2 && canGoToStep2) ||
          (item.step === 3 && canGoToStep3);
        return (
          <button
            key={item.step}
            type="button"
            disabled={!isClickable}
            onClick={() => isClickable && onSelectStep(item.step)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
              isActive
                ? 'bg-[#1f3d2c] text-white shadow-sm'
                : isClickable
                ? 'text-[#3a4a3e] hover:bg-white/50'
                : 'cursor-not-allowed text-[#8fa896] opacity-60'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}
