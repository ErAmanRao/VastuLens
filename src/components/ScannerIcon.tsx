import { useId } from 'react';

type ScannerIconProps = {
  className?: string;
};

export function ScannerIcon({ className }: ScannerIconProps) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 64" role="img" aria-labelledby={id} className={className}>
      <title id={id}>VastuLens scanner icon</title>
      <rect width="64" height="64" rx="14" fill="#0A1120" />
      <g fill="none" stroke="#4EE0B8" strokeWidth="4" strokeLinecap="round">
        <path d="M13 24V15a2 2 0 0 1 2-2h9" />
        <path d="M40 13h9a2 2 0 0 1 2 2v9" />
        <path d="M51 40v9a2 2 0 0 1-2 2h-9" />
        <path d="M24 51h-9a2 2 0 0 1-2-2v-9" />
      </g>
      <g stroke="#0A1120" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M32 18 45 25.5 32 33 19 25.5Z" fill="#63F0CC" />
        <path d="M19 25.5 32 33v16l-13-7.5Z" fill="#8B7CF7" />
        <path d="M45 25.5 32 33v16l13-7.5Z" fill="#5344D6" />
      </g>
    </svg>
  );
}
