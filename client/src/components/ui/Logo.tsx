import React from 'react';

interface LogoProps {
  className?: string;
  textClassName?: string;
  showTagline?: boolean;
  taglineClassName?: string;
}

/**
 * Uber-style wordmark logo: lowercase geometric sans wordmark, no tile.
 */
export function LogoWordmark({ className = '', textClassName = '' }: { className?: string; textClassName?: string }) {
  return (
    <span className={`font-display font-black lowercase tracking-tight text-text-primary select-none ${className}`}>
      <span className={textClassName}>parksense</span>
    </span>
  );
}

export default function Logo({
  className = '',
  textClassName = '',
  showTagline = false,
  taglineClassName = '',
}: LogoProps) {
  return (
    <div className={`flex flex-col ${className}`}>
      <LogoWordmark textClassName={textClassName} />
      {showTagline && (
        <span className={`text-[8px] font-black tracking-[0.25em] text-accent uppercase font-mono ${taglineClassName}`}>
          AKTU Smart Campus
        </span>
      )}
    </div>
  );
}
