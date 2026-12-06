// Live 9:16 phone-proportion preview frame for the Card PNG Studio.
import React from 'react';

interface CardPreviewFrameProps {
  title: string;
  loadingLabel: string;
  previewUrl: string | null;
  isRendering: boolean;
}

export const CardPreviewFrame: React.FC<CardPreviewFrameProps> = ({ title, loadingLabel, previewUrl, isRendering }) => (
  <div className="flex flex-col items-center gap-2">
    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{title}</div>
    <div className="relative w-full max-w-[300px] aspect-[9/16] overflow-hidden rounded-[22px] border-2 border-[#CFE0DD] dark:border-[#23383D] bg-[#091015] shadow-lg">
      {previewUrl ? (
        <img src={previewUrl} alt={title} className="h-full w-full object-contain" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-slate-400">
          {loadingLabel}
        </div>
      )}
      {isRendering && previewUrl && (
        <div className="absolute inset-x-0 bottom-2 flex justify-center">
          <span className="rounded-full bg-slate-950/80 px-2.5 py-1 text-[10px] font-semibold text-slate-200">
            {loadingLabel}
          </span>
        </div>
      )}
    </div>
  </div>
);
