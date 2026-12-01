"use client";

import { cn } from "@/lib/utils";

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, className }: BrandLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-surface-elevated border border-border-strong overflow-hidden">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M12 2.5L20 6.8V13.2C20 17.5 16.6 20.6 12 22C7.4 20.6 4 17.5 4 13.2V6.8L12 2.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            className="text-accent-violet"
          />
          <path
            d="M8.5 12.2L11 14.7L15.8 9.6"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-accent-cyan"
          />
          <circle cx="12" cy="5.5" r="1.2" className="fill-accent-cyan" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-[14px] font-semibold tracking-tight text-ink-primary">
            API <span className="text-accent-violet">Guardian</span>
          </span>
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-ink-muted mt-0.5">
            Intel Engine
          </span>
        </div>
      )}
    </div>
  );
}
