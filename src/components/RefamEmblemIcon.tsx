import React from 'react';

interface RefamEmblemIconProps {
  className?: string;
}

/**
 * Custom REFAM emblem SVG:
 * Gold/mustard (#D4A017) outline heart enclosing four family silhouettes
 * in navy blue (#1E3A8A) and sky blue (#0EA5E9), with zero clipped text.
 */
export const RefamEmblemIcon: React.FC<RefamEmblemIconProps> = ({ className = 'h-10 w-10' }) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle dark interior backing for clean contrast */}
      <path
        d="M32 56.5C32 56.5 9.5 42.4 9.5 23.6C9.5 15.8 15.4 10.2 22.4 10.2C26.9 10.2 30.2 12.6 32 15.6C33.8 12.6 37.1 10.2 41.6 10.2C48.6 10.2 54.5 15.8 54.5 23.6C54.5 42.4 32 56.5 32 56.5Z"
        fill="#111827"
      />

      {/* Left adult silhouette (navy blue #1E3A8A) */}
      <circle cx="23" cy="22" r="3.6" fill="#1E3A8A" stroke="#60A5FA" strokeWidth="0.9" />
      <path
        d="M16.5 36.5C16.5 30.8 19.3 27.6 23 27.6C26.7 27.6 29.5 30.8 29.5 36.5V39.2H16.5V36.5Z"
        fill="#1E3A8A"
        stroke="#60A5FA"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />

      {/* Right adult silhouette (navy blue #1E3A8A) */}
      <circle cx="41" cy="22" r="3.6" fill="#1E3A8A" stroke="#60A5FA" strokeWidth="0.9" />
      <path
        d="M34.5 36.5C34.5 30.8 37.3 27.6 41 27.6C44.7 27.6 47.5 30.8 47.5 36.5V39.2H34.5V36.5Z"
        fill="#1E3A8A"
        stroke="#60A5FA"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />

      {/* Center-left child silhouette (sky blue #0EA5E9) */}
      <circle cx="28.3" cy="29.5" r="2.7" fill="#0EA5E9" stroke="#BAE6FD" strokeWidth="0.7" />
      <path
        d="M23.5 42.2C23.5 37.4 25.5 34.4 28.3 34.4C31.1 34.4 33.1 37.4 33.1 42.2V44.2H23.5V42.2Z"
        fill="#0EA5E9"
        stroke="#BAE6FD"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />

      {/* Center-right child silhouette (sky blue #0EA5E9) */}
      <circle cx="35.7" cy="30.3" r="2.5" fill="#0EA5E9" stroke="#BAE6FD" strokeWidth="0.7" />
      <path
        d="M31.2 42.8C31.2 38.3 33.1 35.4 35.7 35.4C38.3 35.4 40.2 38.3 40.2 42.8V44.6H31.2V42.8Z"
        fill="#0EA5E9"
        stroke="#BAE6FD"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />

      {/* Outer gold/mustard outline heart (#D4A017) */}
      <path
        d="M32 56.5C32 56.5 9.5 42.4 9.5 23.6C9.5 15.8 15.4 10.2 22.4 10.2C26.9 10.2 30.2 12.6 32 15.6C33.8 12.6 37.1 10.2 41.6 10.2C48.6 10.2 54.5 15.8 54.5 23.6C54.5 42.4 32 56.5 32 56.5Z"
        stroke="#D4A017"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
