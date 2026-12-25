import React from 'react';

interface IconProps {
  className?: string;
}

export const LetterDesktopIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="9" width="36" height="26" rx="4" fill="#fffaf5" stroke="#4a3746" strokeWidth="2" />
    <path d="M5 11L22 24L39 11" stroke="#4a3746" strokeWidth="2" strokeLinejoin="round" />
    <path d="M18.5 23.2C18.5 21.3 20.1 20 22 21.4C23.9 20 25.5 21.3 25.5 23.2C25.5 25.4 22 27.6 22 27.6C22 27.6 18.5 25.4 18.5 23.2Z" fill="#e85d8a" stroke="#4a3746" strokeWidth="1.3" />
  </svg>
);

export const MemoriesDesktopIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
    <path d="M22 6L26.7 15.6L37.2 17.1L29.6 24.5L31.4 35L22 30L12.6 35L14.4 24.5L6.8 17.1L17.3 15.6L22 6Z" fill="#ffd970" stroke="#4a3746" strokeWidth="2" strokeLinejoin="round" />
    <circle cx="19" cy="21" r="1.4" fill="#4a3746" />
    <circle cx="25" cy="21" r="1.4" fill="#4a3746" />
    <path d="M19.5 24.5C20.5 25.8 23.5 25.8 24.5 24.5" stroke="#4a3746" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const PhotosDesktopIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
    <rect x="6" y="7" width="32" height="30" rx="3.5" fill="#fffaf5" stroke="#4a3746" strokeWidth="2" />
    <rect x="10" y="11" width="24" height="17" rx="1.5" fill="#d7ecff" stroke="#4a3746" strokeWidth="1.5" />
    <circle cx="16" cy="16.5" r="2.3" fill="#ffd970" />
    <path d="M10.5 27L17.5 20.5L22.5 25L27 21.5L33.5 27.5H10.5Z" fill="#9cd46b" stroke="#4a3746" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M16 32.5H28" stroke="#c9a5b6" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const CountdownDesktopIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
    <rect x="6" y="10" width="32" height="27" rx="4" fill="#fffaf5" stroke="#4a3746" strokeWidth="2" />
    <path d="M6 17.5H38" stroke="#4a3746" strokeWidth="2" />
    <rect x="7" y="11" width="30" height="6" rx="2" fill="#f7b7cf" />
    <path d="M14 7V13M30 7V13" stroke="#4a3746" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M18.3 25.2C18.3 23.4 19.9 22.1 22 23.6C24.1 22.1 25.7 23.4 25.7 25.2C25.7 27.8 22 30.5 22 30.5C22 30.5 18.3 27.8 18.3 25.2Z" fill="#e85d8a" stroke="#4a3746" strokeWidth="1.5" />
  </svg>
);

export const ResolutionsDesktopIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
    <rect x="8" y="6" width="28" height="32" rx="4" fill="#f2fbf4" stroke="#4a3746" strokeWidth="2" />
    <path d="M13 15L15.2 17.2L19 13.4" stroke="#3c9b6e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M22 15.5H31" stroke="#4a3746" strokeWidth="2" strokeLinecap="round" />
    <path d="M13 23L15.2 25.2L19 21.4" stroke="#3c9b6e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M22 23.5H31" stroke="#4a3746" strokeWidth="2" strokeLinecap="round" />
    <rect x="13" y="29.5" width="4.5" height="4.5" rx="1" stroke="#4a3746" strokeWidth="1.6" />
    <path d="M22 31.8H29" stroke="#4a3746" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const ReasonsDesktopIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
    <rect x="7" y="7" width="30" height="30" rx="5" fill="#fff2f7" stroke="#4a3746" strokeWidth="2" />
    <path
      d="M22 31.5C22 31.5 12.5 25.4 12.5 18.4C12.5 15.1 15 13 18 13C19.8 13 21.2 13.9 22 15.3C22.8 13.9 24.2 13 26 13C29 13 31.5 15.1 31.5 18.4C31.5 25.4 22 31.5 22 31.5Z"
      fill="#f58eb2"
      stroke="#4a3746"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M16 17.5C16.6 16.4 17.6 15.8 18.7 15.8" stroke="#fff7fa" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const SongAppIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
    <circle cx="22" cy="22" r="15.5" fill="#2c2129" stroke="#4a3746" strokeWidth="2" />
    <circle cx="22" cy="22" r="11" stroke="#5b4655" strokeWidth="1.2" strokeDasharray="3 2" />
    <circle cx="22" cy="22" r="6.2" fill="#f7b7cf" stroke="#4a3746" strokeWidth="1.6" />
    <circle cx="22" cy="22" r="1.8" fill="#fffaf5" />
    <path d="M29 11V21.5" stroke="#fff6f9" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M29 11L35 9.5V14.5L29 16" fill="#ffd970" stroke="#4a3746" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
);

export const HeartExeIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
    <path
      d="M22 36.5C22 36.5 7 27.4 7 16.5C7 11.4 10.9 8 15.5 8C18.4 8 20.8 9.5 22 11.7C23.2 9.5 25.6 8 28.5 8C33.1 8 37 11.4 37 16.5C37 27.4 22 36.5 22 36.5Z"
      fill="#f4729f"
      stroke="#4a3746"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <rect x="13" y="13" width="3.5" height="3.5" rx="0.5" fill="#fff6f9" />
    <rect x="16.5" y="11" width="2.5" height="2.5" rx="0.5" fill="#ffe0ec" />
    <path d="M33 6L34.2 8.8L37 10L34.2 11.2L33 14L31.8 11.2L29 10L31.8 8.8L33 6Z" fill="#ffd970" stroke="#4a3746" strokeWidth="1" />
  </svg>
);

export const VoiceMemoIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
    <rect x="6" y="8" width="32" height="28" rx="6" fill="#fff5f9" stroke="#4a3746" strokeWidth="2" />
    <path d="M12 22V22M16 17V27M20 13V31M24 18V26M28 15V29M32 20V24" stroke="#e5598a" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="12" cy="22" r="1.4" fill="#e5598a" />
  </svg>
);

export const MemoryMapIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
    <path d="M6 12L16.5 8.5L27.5 12L38 8.5V32.5L27.5 36L16.5 32.5L6 36V12Z" fill="#f7efd9" stroke="#4a3746" strokeWidth="2" strokeLinejoin="round" />
    <path d="M16.5 8.5V32.5M27.5 12V36" stroke="#c8b796" strokeWidth="1.6" />
    <path d="M8 25C13 23 19 26 25 22C30 19 34 21 36.5 19.5" stroke="#8fc7b0" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M22 13C18.9 13 16.5 15.4 16.5 18.4C16.5 22.4 22 27.5 22 27.5C22 27.5 27.5 22.4 27.5 18.4C27.5 15.4 25.1 13 22 13Z" fill="#e85d8a" stroke="#4a3746" strokeWidth="1.6" />
    <circle cx="22" cy="18.2" r="2.2" fill="#fffaf5" />
  </svg>
);

export const RoseKeepsakeIcon: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
    <rect x="6" y="6" width="32" height="32" rx="7" fill="#201922" stroke="#4a3746" strokeWidth="2" />
    <path d="M22 34V22.5" stroke="#5db26a" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M22 29C18 28.8 15.3 26.6 14.8 24C18 24 20.6 25.7 22 29Z" fill="#77c67f" />
    <path d="M22 26.5C26 26.3 28.7 24.1 29.2 21.5C26 21.5 23.4 23.2 22 26.5Z" fill="#92d699" />
    <circle cx="22" cy="16.2" r="7.2" fill="#f195b2" stroke="#ffd8e6" strokeWidth="1.2" />
    <circle cx="22" cy="16" r="4.3" fill="#e26a92" />
    <path d="M19.2 15.2C20.5 13.7 23.3 13.7 24.5 15.4C25.2 16.7 24 18.6 22 18.5C20.4 18.4 19.6 17.1 20.6 16" stroke="#ffe5ee" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);
