import { cn } from "@/lib/utils";

export function Logo({
  className,
  showWordmark = true,
}: {
  className?: string;
  showWordmark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
          <path
            d="M5 19V8.2C5 7.5 5.5 7 6.2 7H12c2.8 0 5 2.2 5 5s-2.2 5-5 5H9v1c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1Z"
            fill="currentColor"
          />
        </svg>
      </span>
      {showWordmark ? (
        <span className="text-base font-semibold tracking-tight text-foreground">
          OpsPilot<span className="text-primary"> AI</span>
        </span>
      ) : null}
    </span>
  );
}
