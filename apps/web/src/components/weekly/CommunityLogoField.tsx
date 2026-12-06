// Community logo local file uploader with preview, validation, and remove control.
import React, { useRef } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { readFileAsDataUrl, validateCommunityLogoFile } from './cardImageLoader';

interface CommunityLogoFieldProps {
  label: string;
  uploadLabel: string;
  removeLabel: string;
  errorType: string;
  errorSize: string;
  logoDataUrl: string | null;
  error: string | null;
  onChangeLogo: (dataUrl: string | null) => void;
  onChangeError: (err: string | null) => void;
}

export const CommunityLogoField: React.FC<CommunityLogoFieldProps> = ({
  label,
  uploadLabel,
  removeLabel,
  errorType,
  errorSize,
  logoDataUrl,
  error,
  onChangeLogo,
  onChangeError,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const validation = validateCommunityLogoFile(file);
    if (!validation.ok) {
      onChangeError(validation.reason === 'size' ? errorSize : errorType);
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      onChangeLogo(dataUrl);
      onChangeError(null);
    } catch {
      onChangeError(errorType);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#CFE0DD] dark:border-[#23383D] bg-[#EAF2F0]/60 dark:bg-[#17262A]/60 p-3">
      <div className="flex items-center gap-3 min-w-0">
        {logoDataUrl ? (
          <img
            src={logoDataUrl}
            alt={label}
            className="h-10 w-10 rounded-lg border border-slate-900/10 bg-slate-900/80 object-contain p-1 shrink-0"
          />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-slate-400 text-slate-400 shrink-0">
            <ImagePlus size={16} />
          </div>
        )}
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#1A3538] dark:text-[#E8F3F4]">{label}</div>
          {error && <div className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">{error}</div>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="glass-control inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#1A3538] dark:text-[#E8F3F4]"
        >
          <ImagePlus size={14} />
          <span>{uploadLabel}</span>
        </button>
        {logoDataUrl && (
          <button
            type="button"
            onClick={() => onChangeLogo(null)}
            aria-label={removeLabel}
            className="glass-control inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400"
          >
            <Trash2 size={13} />
            <span>{removeLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
};
