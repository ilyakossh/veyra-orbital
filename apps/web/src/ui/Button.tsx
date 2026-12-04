import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '../lib/cn';

type Variant = 'primary' | 'ghost' | 'quiet';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

const variants: Record<Variant, string> = {
  primary:
    'bg-ivory text-void hover:bg-white shadow-[0_0_0_1px_rgb(236_230_218/0.4),0_8px_30px_-8px_rgb(228_185_127/0.45)] hover:shadow-[0_0_0_1px_rgb(255_255_255/0.6),0_10px_40px_-6px_rgb(228_185_127/0.6)]',
  ghost: 'text-ivory border border-line-strong hover:border-ivory/50 hover:bg-ivory/[0.04]',
  quiet: 'text-mist hover:text-ivory',
};

const sizes = {
  sm: 'h-9 px-4 text-[13px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-13 px-7 text-[15px]',
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'primary', size = 'md', loading, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'group relative inline-flex select-none items-center justify-center gap-2 rounded-full font-medium tracking-[-0.01em]',
        'transition-[background-color,box-shadow,border-color,color,transform,opacity] duration-300 ease-out-expo',
        'active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {loading && (
        <span
          aria-hidden
          className="size-3.5 animate-spin rounded-full border-[1.5px] border-current border-r-transparent"
        />
      )}
      {children}
    </button>
  );
});

export function Arrow({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      className={cn('size-3.5 transition-transform duration-300 ease-out-expo group-hover:translate-x-0.5', className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
