import React from 'react';

const SIZES = {
  sm: { box: 'w-8 h-8', px: 32 },
  md: { box: 'w-10 h-10', px: 40 },
  lg: { box: 'w-11 h-11', px: 44 },
  xl: { box: 'w-10 h-10 sm:w-12 sm:h-12', px: 48 },
};

export default function Logo({ size = 'md', className = '' }) {
  const { box, px } = SIZES[size] || SIZES.md;

  return (
    <div className={`${box} rounded-full overflow-hidden shrink-0 ${className}`}>
      <img
        src="/logo-96.webp"
        srcSet="/logo-96.webp 1x, /logo-144.webp 2x"
        width={px}
        height={px}
        decoding="async"
        alt="femora logo"
        className="w-full h-full object-cover"
      />
    </div>
  );
}
