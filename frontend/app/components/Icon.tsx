import React from 'react';

export type IconType = 
  | 'chevron-right'
  | 'plus'
  | 'calendar'
  | 'clock'
  | 'lightning'
  | 'edit'
  | 'trash'
  | 'image'
  | 'alert'
  | 'close'
  | 'dependency'
  | 'dependent';

interface IconProps {
  type: IconType;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const ICON_SIZES = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5', 
  lg: 'w-6 h-6'
};

const ICON_PATHS: Record<IconType, string> = {
  'chevron-right': 'M9 5l7 7-7 7',
  'plus': 'M12 4v16m8-8H4',
  'calendar': 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  'clock': 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
  'lightning': 'M13 10V3L4 14h7v7l9-11h-7z',
  'edit': 'M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z',
  'trash': 'M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16',
  'image': 'M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  'alert': 'M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  'close': 'M6 18L18 6M6 6l12 12',
  'dependency': 'M17 8l4 4m0 0l-4 4m4-4H3',
  'dependent': 'M7 16l-4-4m0 0l4-4m-4 4h18'
};

const Icon: React.FC<IconProps> = ({ type, className = '', size = 'md' }) => {
  return (
    <svg 
      className={`${ICON_SIZES[size]} ${className}`}
      fill="none" 
      stroke="currentColor" 
      viewBox="0 0 24 24"
    >
      <path 
        strokeLinecap="round" 
        strokeLinejoin="round" 
        strokeWidth={2} 
        d={ICON_PATHS[type]} 
      />
    </svg>
  );
};

export default Icon;
