import {
  AsYouType,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js/min';

export type { CountryCode };

/** ISO 3166-1 alpha-2 codes known to the phone metadata — also our list of nationalities. */
export const COUNTRY_CODES: readonly CountryCode[] = getCountries();
const COUNTRY_SET = new Set<string>(COUNTRY_CODES);

export function isCountryCode(value: string): value is CountryCode {
  return COUNTRY_SET.has(value);
}

export function dialCode(country: CountryCode): string {
  return `+${getCountryCallingCode(country)}`;
}

/** A valid international number → its E.164 form (+37255550100), otherwise null. */
export function normalizePhone(value: string, country?: CountryCode): string | null {
  const parsed = parsePhoneNumberFromString(value, country);
  return parsed?.isValid() ? parsed.number : null;
}

/** Country implied by an international number as it is being typed ("+372 5…" → EE). */
export function countryFromNumber(value: string): CountryCode | undefined {
  if (!value.trim().startsWith('+')) return undefined;
  const typing = new AsYouType();
  typing.input(value);
  return typing.getCountry();
}

/** Formats a national number for display while typing, e.g. "55550100" → "5555 0100" for EE. */
export function formatNational(value: string, country: CountryCode): string {
  return new AsYouType(country).input(value);
}
