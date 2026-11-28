import React from 'react';

export default function StickyActionBar({ variant = 'card', className = '', children }) {
  const variantClass = variant === 'page' ? 'sticky-actions--page' : 'sticky-actions--card';

  return (
    <div className={`sticky-actions ${variantClass} ${className}`}>
      {children}
    </div>
  );
}
