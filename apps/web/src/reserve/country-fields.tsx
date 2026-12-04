import {
  COUNTRY_CODES,
  countryFromNumber,
  dialCode,
  formatNational,
  isCountryCode,
  type CountryCode,
} from '@veyra/shared';
import { useId, useMemo } from 'react';
import { cn } from '../lib/cn';
import { FieldError } from './fields';

const names = new Intl.DisplayNames(['en'], { type: 'region' });

/** Countries sorted by English name, computed once. */
const COUNTRIES = COUNTRY_CODES.map((code) => ({ code, name: names.of(code) ?? code })).sort((a, b) =>
  a.name.localeCompare(b.name, 'en'),
);

export function countryName(code: string) {
  return isCountryCode(code) ? (names.of(code) ?? code) : code;
}

/** Best guess from the browser's language tags ("ru-RU" → RU, "en-US" → US); undefined if none carries a region. */
export function guessCountry(): CountryCode | undefined {
  const tags = typeof navigator === 'undefined' ? [] : [...(navigator.languages ?? []), navigator.language];
  for (const tag of tags) {
    try {
      const region = new Intl.Locale(tag).maximize().region;
      if (region && isCountryCode(region)) return region;
    } catch {
      /* malformed tag — skip */
    }
  }
  return undefined;
}

const shell =
  'rounded-xl border bg-ivory/[0.025] transition-[border-color,background-color,box-shadow] duration-300 focus-within:bg-ivory/[0.05] focus-within:shadow-[0_0_0_4px_rgb(228_185_127/0.08)]';
const chevron = (
  <svg viewBox="0 0 16 16" className="pointer-events-none size-3.5 shrink-0 text-dim" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
    <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

interface CountrySelectProps {
  label: string;
  value: string;
  onChange: (code: CountryCode) => void;
  onBlur?: () => void;
  error?: string;
  autoComplete?: string;
}

/** Native select (best on mobile, fully accessible) styled to match the floating-label inputs. */
export function CountrySelect({ label, value, onChange, onBlur, error, autoComplete }: CountrySelectProps) {
  const id = useId();
  return (
    <div>
      <div className={cn(shell, 'relative', error ? 'border-danger/60' : 'border-line-strong focus-within:border-sun/70')}>
        <label htmlFor={id} className={cn('pointer-events-none absolute left-3.5 text-dim transition-all duration-200', value ? 'top-2 text-[11px]' : 'top-4 text-[15px]')}>
          {label}
        </label>
        <select
          id={id}
          value={value}
          autoComplete={autoComplete}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => isCountryCode(e.target.value) && onChange(e.target.value)}
          onBlur={onBlur}
          className="w-full cursor-pointer appearance-none bg-transparent px-3.5 pb-2.5 pr-10 pt-6 text-[15px] text-ivory outline-none [&>option]:bg-night"
        >
          <option value="" disabled hidden />
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2">{chevron}</span>
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

interface PhoneFieldProps {
  country: CountryCode | '';
  national: string;
  onChange: (next: { country: CountryCode | ''; national: string }) => void;
  onBlur?: () => void;
  error?: string;
}

/**
 * Country code + national number. Typing a "+…" number switches the country automatically;
 * otherwise the number is formatted as you type for the chosen country.
 */
export function PhoneField({ country, national, onChange, onBlur, error }: PhoneFieldProps) {
  const id = useId();
  const selectId = `${id}-country`;
  const options = useMemo(() => COUNTRIES.map((c) => ({ ...c, dial: dialCode(c.code) })), []);

  const handleNumber = (raw: string) => {
    const detected = countryFromNumber(raw);
    if (detected) {
      // "+372 5555 0100" → EE + "5555 0100"
      const dial = dialCode(detected);
      const rest = raw.replace(/^\s*\+/, '+').slice(dial.length).trimStart();
      onChange({ country: detected, national: formatNational(rest, detected) });
      return;
    }
    // Only reformat while typing forward, so backspace over a space still works.
    const formatted = country && raw.length > national.length ? formatNational(raw, country) : raw;
    onChange({ country, national: formatted });
  };

  return (
    <div>
      <div className={cn(shell, 'flex items-stretch', error ? 'border-danger/60' : 'border-line-strong focus-within:border-sun/70')}>
        <div className="relative flex shrink-0 items-center gap-1.5 border-r border-line-strong pl-3.5 pr-3">
          <label htmlFor={selectId} className="sr-only">
            Phone country code
          </label>
          <span aria-hidden className="pt-3 font-mono text-[14px] text-ivory">
            {country ? `${country} ${dialCode(country)}` : '+ —'}
          </span>
          <span className="pt-3">{chevron}</span>
          {/* Transparent native select on top: the compact label shows, the full list opens. */}
          <select
            id={selectId}
            value={country}
            onChange={(e) => isCountryCode(e.target.value) && onChange({ country: e.target.value, national })}
            className="absolute inset-0 cursor-pointer appearance-none opacity-0"
          >
            <option value="" disabled>
              Choose a country
            </option>
            {options.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.dial})
              </option>
            ))}
          </select>
          <span aria-hidden className="pointer-events-none absolute left-3.5 top-2 text-[11px] text-dim">
            Code
          </span>
        </div>
        <div className="relative min-w-0 flex-1">
          <input
            id={id}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="Phone"
            value={national}
            onChange={(e) => handleNumber(e.target.value)}
            onBlur={onBlur}
            aria-invalid={!!error || undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            className="peer w-full bg-transparent px-3.5 pb-2.5 pt-6 text-[15px] text-ivory outline-none placeholder:text-transparent"
          />
          <label
            htmlFor={id}
            className="pointer-events-none absolute left-3.5 top-2 text-[11px] text-dim transition-all duration-200 peer-placeholder-shown:top-4 peer-placeholder-shown:text-[15px] peer-focus:top-2 peer-focus:text-[11px] peer-focus:text-sun"
          >
            Phone
          </label>
        </div>
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
