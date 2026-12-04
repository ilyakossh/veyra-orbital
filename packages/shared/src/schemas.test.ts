import { describe, expect, it } from 'vitest';
import { ageOn, quoteTotalEur, reservationRequestSchema } from './index.js';

const valid = {
  missionId: 'm1',
  tier: 'zenith',
  cabin: 'aurora',
  guests: 2,
  firstName: 'Anne-Marie',
  lastName: "O'Neil",
  email: '  Anne@Example.COM ',
  phone: '+372 5555 0100',
  dateOfBirth: '1984-02-29',
  nationality: 'EE',
  acceptTerms: true,
};

describe('reservationRequestSchema', () => {
  it('accepts and normalises a valid request', () => {
    const parsed = reservationRequestSchema.parse(valid);
    expect(parsed.email).toBe('anne@example.com');
    expect(parsed.notes).toBe('');
  });

  it('rejects more guests than the cabin sleeps', () => {
    const result = reservationRequestSchema.safeParse({ ...valid, cabin: 'meridian', guests: 2 });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['guests']);
  });

  it('rejects impossible calendar dates', () => {
    const result = reservationRequestSchema.safeParse({ ...valid, dateOfBirth: '1990-02-31' });
    expect(result.success).toBe(false);
  });

  it('requires accepted terms', () => {
    expect(reservationRequestSchema.safeParse({ ...valid, acceptTerms: false }).success).toBe(false);
  });

  it('rejects names with markup', () => {
    expect(reservationRequestSchema.safeParse({ ...valid, firstName: '<script>' }).success).toBe(false);
  });

  it('accepts accented Latin names but not other scripts', () => {
    expect(reservationRequestSchema.safeParse({ ...valid, firstName: 'José', lastName: 'Müller' }).success).toBe(true);
    const cyrillic = reservationRequestSchema.safeParse({ ...valid, firstName: 'Илья' });
    expect(cyrillic.success).toBe(false);
    expect(cyrillic.error?.issues[0]?.message).toBe('Use Latin letters, as in your passport');
  });

  it('validates the phone against the country plan and stores E.164', () => {
    expect(reservationRequestSchema.parse(valid).phone).toBe('+37255550100');
    expect(reservationRequestSchema.safeParse({ ...valid, phone: '+372 12' }).success).toBe(false);
    expect(reservationRequestSchema.safeParse({ ...valid, phone: '5555 0100' }).success).toBe(false);
  });

  it('only takes ISO country codes for nationality', () => {
    expect(reservationRequestSchema.safeParse({ ...valid, nationality: 'Estonian' }).success).toBe(false);
  });
});

describe('ageOn', () => {
  it('counts birthdays correctly', () => {
    expect(ageOn('2013-03-14', '2031-03-13')).toBe(17);
    expect(ageOn('2013-03-14', '2031-03-14')).toBe(18);
  });
});

describe('quoteTotalEur', () => {
  it('adds the cabin supplement once per booking', () => {
    expect(quoteTotalEur('zenith', 'aurora', 2)).toBe(720_000 * 2 + 85_000);
  });
});
