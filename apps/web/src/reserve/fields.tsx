import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '../lib/cn';

export function FieldError({ id, message }: { id: string; message?: string }) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.p
          id={id}
          role="alert"
          initial={{ opacity: 0, height: 0, y: -4 }}
          animate={{ opacity: 1, height: 'auto', y: 0 }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.25 }}
          className="pt-1.5 text-[12.5px] text-danger"
        >
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

const inputBase =
  'peer w-full rounded-xl border bg-ivory/[0.025] px-3.5 pb-2.5 pt-6 text-[15px] text-ivory outline-none transition-[border-color,background-color,box-shadow] duration-300 placeholder:text-transparent focus:bg-ivory/[0.05] focus:shadow-[0_0_0_4px_rgb(228_185_127/0.08)]';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: ReactNode;
}

/** Floating-label input. Errors are wired with aria-invalid + aria-describedby. */
export const TextField = forwardRef<HTMLInputElement, InputProps>(function TextField(
  { label, error, hint, className, id: idProp, ...rest },
  ref,
) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const errId = `${id}-error`;
  const hintId = `${id}-hint`;
  return (
    <div className={className}>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          placeholder={label}
          aria-invalid={!!error || undefined}
          aria-describedby={cn(error && errId, hint && hintId) || undefined}
          className={cn(inputBase, error ? 'border-danger/60 focus:border-danger' : 'border-line-strong focus:border-sun/70')}
          {...rest}
        />
        <label
          htmlFor={id}
          className="pointer-events-none absolute left-3.5 top-2 text-[11px] text-dim transition-all duration-200 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[15px] peer-focus:top-2 peer-focus:text-[11px] peer-focus:text-sun"
        >
          {label}
        </label>
      </div>
      {hint && !error && (
        <p id={hintId} className="pt-1.5 text-[12px] text-dim">
          {hint}
        </p>
      )}
      <FieldError id={errId} message={error} />
    </div>
  );
});

interface AreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

export const TextArea = forwardRef<HTMLTextAreaElement, AreaProps>(function TextArea({ label, error, className, ...rest }, ref) {
  const id = useId();
  return (
    <div className={className}>
      <div className="relative">
        <textarea
          ref={ref}
          id={id}
          placeholder={label}
          rows={3}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(inputBase, 'resize-none', error ? 'border-danger/60' : 'border-line-strong focus:border-sun/70')}
          {...rest}
        />
        <label
          htmlFor={id}
          className="pointer-events-none absolute left-3.5 top-2 text-[11px] text-dim transition-all duration-200 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[15px] peer-focus:top-2 peer-focus:text-[11px] peer-focus:text-sun"
        >
          {label}
        </label>
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
});
