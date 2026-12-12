import React from 'react';

export const BirthdayCakeThreeCandlesIcon: React.FC<{ className?: string }> = ({
  className = 'h-7 w-7',
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* 3 flames */}
    <path
      d="M10 4.5C10.9 5.6 11.2 6.5 10.6 7.4C10.2 8 9.4 8 9.2 7.3C9 6.6 9.3 5.5 10 4.5Z"
      fill="#FCD34D"
      stroke="#F59E0B"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path
      d="M16 3.5C16.9 4.6 17.2 5.5 16.6 6.4C16.2 7 15.4 7 15.2 6.3C15 5.6 15.3 4.5 16 3.5Z"
      fill="#FCD34D"
      stroke="#F59E0B"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <path
      d="M22 4.5C22.9 5.6 23.2 6.5 22.6 7.4C22.2 8 21.4 8 21.2 7.3C21 6.6 21.3 5.5 22 4.5Z"
      fill="#FCD34D"
      stroke="#F59E0B"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    {/* 3 candles */}
    <path d="M10 9.2V13" stroke="#F59E0B" strokeWidth="2.1" strokeLinecap="round" />
    <path d="M16 8.5V13" stroke="#F59E0B" strokeWidth="2.1" strokeLinecap="round" />
    <path d="M22 9.2V13" stroke="#F59E0B" strokeWidth="2.1" strokeLinecap="round" />
    {/* Cake body */}
    <rect
      x="5.5"
      y="13"
      width="21"
      height="13.5"
      rx="3"
      stroke="#F59E0B"
      strokeWidth="2.1"
    />
    {/* Scalloped frosting */}
    <path
      d="M5.5 18.2C7.2 19.6 8.9 19.6 10.7 18.2C12.4 16.8 14.1 16.8 16 18.2C17.8 19.6 19.5 19.6 21.3 18.2C23.1 16.8 24.8 16.8 26.5 18.2"
      stroke="#F59E0B"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Base plate */}
    <path d="M3.5 26.5H28.5" stroke="#F59E0B" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);
