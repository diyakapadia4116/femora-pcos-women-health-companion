import React from 'react';

export default function PageContainer({ width = '7xl', className = '', children }) {
  const maxWidth = width === '4xl' ? 'max-w-4xl' : 'max-w-7xl';

  return (
    <div className={`p-4 sm:p-6 lg:p-8 mx-auto w-full ${maxWidth} space-y-6 sm:space-y-8 animate-fadeIn ${className}`}>
      {children}
    </div>
  );
}
