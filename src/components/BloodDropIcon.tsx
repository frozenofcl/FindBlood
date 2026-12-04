import React from 'react';

interface BloodDropIconProps {
  className?: string;
  variant?: 'solid' | 'gradient' | 'outline';
  size?: number;
}

export const BloodDropIcon: React.FC<BloodDropIconProps> = ({
  className = 'w-5 h-5 text-blood-600',
  variant = 'solid',
  size,
}) => {
  const style = size ? { width: size, height: size } : {};

  if (variant === 'gradient') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`inline-block ${className}`}
        style={style}
      >
        <defs>
          <linearGradient id="bloodGradient" x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f87171" />
            <stop offset="50%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#991b1b" />
          </linearGradient>
        </defs>
        <path
          d="M12 2.5C12 2.5 5 11 5 15.5C5 19.0899 7.91015 22 11.5 22C15.0899 22 18 19.0899 18 15.5C18 11 12 2.5 12 2.5Z"
          fill="url(#bloodGradient)"
        />
        <path
          d="M9.5 13C9.5 13 8.5 15 9 17.5"
          stroke="white"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>
    );
  }

  if (variant === 'outline') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`inline-block ${className}`}
        style={style}
      >
        <path d="M12 2.5C12 2.5 5 11 5 15.5C5 19.0899 7.91015 22 11.5 22C15.0899 22 18 19.0899 18 15.5C18 11 12 2.5 12 2.5Z" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`inline-block ${className}`}
      style={style}
    >
      <path d="M12 2.5C12 2.5 5 11 5 15.5C5 19.0899 7.91015 22 11.5 22C15.0899 22 18 19.0899 18 15.5C18 11 12 2.5 12 2.5Z" />
    </svg>
  );
};
