import { useState } from 'react';

interface SubjectArtworkProps {
  coverKey: string;
  alt: string;
  className?: string;
}

export const HERO_IMAGE_URL = '/src/assets/images/hero_learning_workspace_1798691527960.jpg';
export const SDG_BANNER_URL = '/src/assets/images/sdg_education_banner_1798691527550.jpg';
const CS_IMAGE_URL = '/src/assets/images/subject_computer_science_1798691526905.jpg';
const SCIENCES_IMAGE_URL = '/src/assets/images/subject_sciences_lab_1798691528023.jpg';

export function SubjectArtwork({ coverKey, alt, className = 'w-full h-40' }: SubjectArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (coverKey === 'cs_image' && !imgFailed) {
    return (
      <img
        src={CS_IMAGE_URL}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${className} object-cover bg-[#f2f3f5] dark:bg-[#1e222d]`}
      />
    );
  }

  if (coverKey === 'science_image' && !imgFailed) {
    return (
      <img
        src={SCIENCES_IMAGE_URL}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${className} object-cover bg-[#f2f3f5] dark:bg-[#1e222d]`}
      />
    );
  }

  if (coverKey === 'ai_svg') {
    return (
      <div className={`${className} relative overflow-hidden bg-[#f4f5f7] dark:bg-[#1a1e28] flex items-center justify-center`}>
        <svg viewBox="0 0 320 180" className="w-full h-full" aria-hidden="true">
          <defs>
            <pattern id="ai-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="currentColor" className="text-slate-300/60 dark:text-slate-700/50" strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect width="320" height="180" fill="url(#ai-grid)" />
          <g stroke="currentColor" className="text-slate-400 dark:text-slate-600" strokeWidth="1.2">
            <line x1="70" y1="45" x2="160" y2="55" />
            <line x1="70" y1="45" x2="160" y2="90" />
            <line x1="70" y1="90" x2="160" y2="55" />
            <line x1="70" y1="90" x2="160" y2="125" />
            <line x1="70" y1="135" x2="160" y2="90" />
            <line x1="70" y1="135" x2="160" y2="125" />
            <line x1="160" y1="55" x2="250" y2="75" />
            <line x1="160" y1="90" x2="250" y2="75" />
            <line x1="160" y1="90" x2="250" y2="115" />
            <line x1="160" y1="125" x2="250" y2="115" />
          </g>
          {[45, 90, 135].map((y) => (
            <circle key={`l-${y}`} cx="70" cy={y} r="7" className="fill-white dark:fill-slate-800 stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.5" />
          ))}
          {[55, 125].map((y) => (
            <circle key={`m-${y}`} cx="160" cy={y} r="8" className="fill-slate-900 dark:fill-slate-200" />
          ))}
          <circle cx="160" cy="90" r="10" className="fill-[#e1251b]" />
          {[75, 115].map((y) => (
            <circle key={`r-${y}`} cx="250" cy={y} r="8" className="fill-white dark:fill-slate-800 stroke-slate-700 dark:stroke-slate-300" strokeWidth="1.5" />
          ))}
        </svg>
      </div>
    );
  }

  if (coverKey === 'math_svg') {
    return (
      <div className={`${className} relative overflow-hidden bg-[#f4f5f7] dark:bg-[#1a1e28] flex items-center justify-center`}>
        <svg viewBox="0 0 320 180" className="w-full h-full" aria-hidden="true">
          <g stroke="currentColor" className="text-slate-300 dark:text-slate-700" strokeWidth="1">
            <line x1="28" y1="148" x2="292" y2="148" />
            <line x1="56" y1="20" x2="56" y2="160" />
            <line x1="56" y1="108" x2="288" y2="108" strokeDasharray="3 4" />
            <line x1="168" y1="24" x2="168" y2="148" strokeDasharray="3 4" />
          </g>
          <path d="M 56 142 C 110 135, 136 52, 168 48 C 204 44, 226 112, 286 92" fill="none" className="stroke-slate-900 dark:stroke-slate-200" strokeWidth="2.2" />
          <line x1="108" y1="88" x2="228" y2="30" className="stroke-[#e1251b]" strokeWidth="1.6" strokeDasharray="5 3" />
          <circle cx="168" cy="48" r="5" className="fill-[#e1251b]" />
          <rect x="218" y="122" width="54" height="16" rx="2" className="fill-white/80 dark:fill-slate-800/80 stroke-slate-300 dark:stroke-slate-600" strokeWidth="0.8" />
          <text x="245" y="133" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono, monospace" className="fill-slate-700 dark:fill-slate-200">f'(x) = 0</text>
        </svg>
      </div>
    );
  }

  if (coverKey === 'bio_svg') {
    return (
      <div className={`${className} relative overflow-hidden bg-[#f4f5f7] dark:bg-[#1a1e28] flex items-center justify-center`}>
        <svg viewBox="0 0 320 180" className="w-full h-full" aria-hidden="true">
          <path d="M 35 60 C 90 15, 140 165, 195 90 C 235 35, 265 135, 295 85" fill="none" className="stroke-slate-900 dark:stroke-slate-200" strokeWidth="2" />
          <path d="M 35 120 C 90 165, 140 15, 195 90 C 235 145, 265 45, 295 95" fill="none" className="stroke-slate-500 dark:stroke-slate-400" strokeWidth="2" />
          {[62, 92, 122, 152, 222, 252].map((x, idx) => (
            <line
              key={x}
              x1={x}
              y1={idx % 2 === 0 ? 52 : 68}
              x2={x}
              y2={idx % 2 === 0 ? 128 : 112}
              className={idx === 2 ? 'stroke-[#e1251b]' : 'stroke-slate-400 dark:stroke-slate-600'}
              strokeWidth="1.8"
            />
          ))}
          <circle cx="195" cy="90" r="6" className="fill-[#e1251b]" />
        </svg>
      </div>
    );
  }

  return (
    <div className={`${className} relative overflow-hidden bg-[#f4f5f7] dark:bg-[#1a1e28] flex items-center justify-center`}>
      <svg viewBox="0 0 320 180" className="w-full h-full" aria-hidden="true">
        <rect x="64" y="34" width="136" height="112" rx="4" className="fill-white dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-600" strokeWidth="1.2" />
        <line x1="84" y1="58" x2="178" y2="58" className="stroke-slate-900 dark:stroke-slate-200" strokeWidth="2.5" />
        <line x1="84" y1="78" x2="174" y2="78" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.5" />
        <line x1="84" y1="92" x2="164" y2="92" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.5" />
        <line x1="84" y1="106" x2="148" y2="106" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="1.5" />
        <rect x="176" y="76" width="84" height="62" rx="4" className="fill-slate-900 dark:fill-slate-100" />
        <line x1="192" y1="98" x2="242" y2="98" className="stroke-white dark:stroke-slate-900" strokeWidth="2" />
        <line x1="192" y1="112" x2="226" y2="112" className="stroke-[#e1251b]" strokeWidth="2.2" />
      </svg>
    </div>
  );
}
