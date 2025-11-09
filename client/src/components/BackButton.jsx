import React from 'react';

export default function BackButton({ fallback = '/dashboard', className = '', children = '← Back' }) {
  const handleClick = () => {
    try {
      if (window.history.length > 1) window.history.back();
      else window.location.href = fallback;
    } catch (e) {
      window.location.href = fallback;
    }
  };

  return (
    <button type="button" onClick={handleClick} className={className}>
      {children}
    </button>
  );
}
