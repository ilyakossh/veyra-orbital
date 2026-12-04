import {
  CABINS,
  TIERS,
  depositFor,
  dialCode,
  formatEur,
  getCabin,
  getTier,
  quoteTotalEur,
  type MissionDTO,
} from '@veyra/shared';
import { useFormContext, useWatch } from 'react-hook-form';
import { cn } from '../lib/cn';
import { useEffect } from 'react';
import { CountrySelect, PhoneField, countryName, guessCountry } from './country-fields';
import { FieldError, TextArea, TextField } from './fields';
import { formatDate, type FormValues } from './form';

const cardBase =
  'relative flex cursor-pointer rounded-2xl border p-4 transition-[border-color,background-color,box-shadow] duration-300 has-[:focus-visible]:shadow-[0_0_0_2px_var(--color-sun)] sm:p-5';
const cardIdle = 'border-line-strong bg-ivory/[0.02] hover:border-ivory/35 hover:bg-ivory/[0.04]';
const cardActive = 'border-sun/70 bg-sun/[0.07] shadow-[0_10px_40px_-20px_rgb(228_185_127/0.6)]';

function Radio({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors',
        checked ? 'border-sun' : 'border-line-strong',
      )}
    >
      <span className={cn('size-2 rounded-full bg-sun transition-transform duration-300 ease-out-expo', checked ? 'scale-100' : 'scale-0')} />
    </span>
  );
}

function totalSeatsLeft(m: MissionDTO) {
  return Object.values(m.availability).reduce((a, b) => a + b, 0);
}

export function MissionStep({ missions }: { missions: MissionDTO[] }) {
  const { register, formState, control } = useFormContext<FormValues>();
  const [missionId, tier] = useWatch({ control, name: ['missionId', 'tier'] });

  return (
    <div className="flex flex-col gap-9">
      <fieldset>
        <legend className="eyebrow mb-3">Launch date · 2031</legend>
        <div className="grid gap-2.5" role="radiogroup" aria-describedby="missionId-error">
          {missions.map((m) => {
            const left = totalSeatsLeft(m);
            const soldOut = left === 0;
            const checked = missionId === m.id;
            return (
              <label key={m.id} className={cn(cardBase, checked ? cardActive : cardIdle, soldOut && 'pointer-events-none opacity-40')}>
                <input type="radio" value={m.id} disabled={soldOut} className="sr-only" {...register('missionId')} />
                <span className="flex w-full items-start gap-4">
                  <Radio checked={checked} />
                  <span className="flex flex-1 flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <span>
                      <span className="block text-[15px] text-ivory">
                        {formatDate(m.launchDate, { weekday: 'short', day: 'numeric', month: 'long' })}
                      </span>
                      <span className="block text-[13px] text-dim">
                        Returns {formatDate(m.returnDate, { day: 'numeric', month: 'long' })} · 7 nights
                      </span>
                    </span>
                    <span className="flex items-center gap-3 font-mono text-[11px]">
                      <span className="text-dim">{m.code}</span>
                      <span className={cn(soldOut ? 'text-danger' : left <= 3 ? 'text-sun' : 'text-mist')}>
                        {soldOut ? 'Sold out' : `${left} cabin${left === 1 ? '' : 's'} left`}
                      </span>
                    </span>
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        <FieldError id="missionId-error" message={formState.errors.missionId?.message} />
      </fieldset>

      <fieldset>
        <legend className="eyebrow mb-3">Mission tier</legend>
        <div className="grid gap-2.5 sm:grid-cols-3" role="radiogroup">
          {TIERS.map((t) => {
            const checked = tier === t.id;
            return (
              <label key={t.id} className={cn(cardBase, 'flex-col gap-1', checked ? cardActive : cardIdle)}>
                <input type="radio" value={t.id} className="sr-only" {...register('tier')} />
                <span className="flex items-center justify-between">
                  <span className="display text-2xl">{t.name}</span>
                  <Radio checked={checked} />
                </span>
                <span className="font-mono text-[12px] text-mist">{formatEur(t.pricePerGuestEur)}</span>
                <span className="text-[12px] text-dim">per guest</span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

export function CabinStep({ mission }: { mission?: MissionDTO }) {
  const { register, formState, control, setValue } = useFormContext<FormValues>();
  const [cabinId, guests] = useWatch({ control, name: ['cabin', 'guests'] });
  const max = cabinId ? getCabin(cabinId).maxGuests : 4;

  const setGuests = (n: number) => setValue('guests', Math.min(max, Math.max(1, n)), { shouldValidate: formState.isSubmitted });

  return (
    <div className="flex flex-col gap-9">
      <fieldset>
        <legend className="eyebrow mb-3">Cabin on {mission?.code}</legend>
        <div className="grid gap-2.5" role="radiogroup" aria-describedby="cabin-error">
          {CABINS.map((c) => {
            const left = mission?.availability[c.id] ?? c.unitsPerMission;
            const soldOut = left <= 0;
            const checked = cabinId === c.id;
            return (
              <label key={c.id} className={cn(cardBase, checked ? cardActive : cardIdle, soldOut && 'pointer-events-none opacity-40')}>
                <input
                  type="radio"
                  value={c.id}
                  disabled={soldOut}
                  className="sr-only"
                  {...register('cabin', {
                    onChange: () => {
                      // Keep the guest count inside the new cabin's limit.
                      if (guests > c.maxGuests) setValue('guests', c.maxGuests);
                    },
                  })}
                />
                <span className="flex w-full items-start gap-4">
                  <Radio checked={checked} />
                  <span className="flex flex-1 flex-col gap-1">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <span className="display text-2xl">{c.name}</span>
                      <span className="font-mono text-[12px] text-mist">
                        {c.supplementEur === 0 ? 'Included' : `+ ${formatEur(c.supplementEur)}`}
                      </span>
                    </span>
                    <span className="text-[13px] leading-relaxed text-mist">{c.description}</span>
                    <span className="mt-1 flex gap-4 font-mono text-[11px] text-dim">
                      <span>{c.areaM2} m²</span>
                      <span>Sleeps {c.maxGuests}</span>
                      <span className={cn(soldOut ? 'text-danger' : left === 1 ? 'text-sun' : '')}>
                        {soldOut ? 'Sold out' : `${left} of ${c.unitsPerMission} left`}
                      </span>
                    </span>
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        <FieldError id="cabin-error" message={formState.errors.cabin?.message} />
      </fieldset>

      <fieldset>
        <legend className="eyebrow mb-3">Guests</legend>
        <div className="flex items-center justify-between rounded-2xl border border-line-strong bg-ivory/[0.02] p-2 pl-5">
          <span className="text-[15px]" id="guests-label">
            {guests} {guests === 1 ? 'guest' : 'guests'}
            <span className="ml-2 text-[13px] text-dim">max {max}</span>
          </span>
          <div className="flex gap-1.5" role="group" aria-labelledby="guests-label">
            <StepperButton label="Remove a guest" disabled={guests <= 1} onClick={() => setGuests(guests - 1)}>
              <path d="M4 8h8" />
            </StepperButton>
            <StepperButton label="Add a guest" disabled={guests >= max} onClick={() => setGuests(guests + 1)}>
              <path d="M4 8h8M8 4v8" />
            </StepperButton>
          </div>
        </div>
        <input type="hidden" {...register('guests', { valueAsNumber: true })} />
        <FieldError id="guests-error" message={formState.errors.guests?.message} />
      </fieldset>
    </div>
  );
}

function StepperButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-10 items-center justify-center rounded-xl border border-line-strong text-ivory transition-colors hover:bg-ivory/[0.06] disabled:opacity-30"
    >
      <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        {children}
      </svg>
    </button>
  );
}

export function GuestStep({ launchDate }: { launchDate?: string }) {
  const { register, formState, control, setValue, getValues } = useFormContext<FormValues>();
  const e = formState.errors;
  const [phoneCountry, phoneNational, nationality] = useWatch({ control, name: ['phoneCountry', 'phoneNational', 'nationality'] });

  // Pre-select the phone country from the browser locale; the guest can change it.
  useEffect(() => {
    if (!getValues('phoneCountry')) {
      const guess = guessCountry();
      if (guess) setValue('phoneCountry', guess);
    }
  }, [getValues, setValue]);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="First name" autoComplete="given-name" error={e.firstName?.message} {...register('firstName')} />
        <TextField label="Last name" autoComplete="family-name" error={e.lastName?.message} {...register('lastName')} />
      </div>
      <TextField label="Email" type="email" inputMode="email" autoComplete="email" error={e.email?.message} {...register('email')} />
      <PhoneField
        country={phoneCountry}
        national={phoneNational}
        error={e.phone?.message}
        onChange={({ country, national }) => {
          setValue('phoneCountry', country);
          setValue('phoneNational', national);
          // The API wants one international string; it re-validates and stores E.164.
          setValue('phone', country && national ? `${dialCode(country)} ${national}` : national, {
            shouldValidate: !!e.phone,
          });
        }}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Date of birth"
          type="date"
          autoComplete="bday"
          max={launchDate}
          min="1900-01-01"
          error={e.dateOfBirth?.message}
          hint="18 or older on launch day"
          {...register('dateOfBirth')}
        />
        <CountrySelect
          label="Nationality"
          value={nationality}
          error={e.nationality?.message}
          onChange={(code) => setValue('nationality', code, { shouldValidate: !!e.nationality })}
        />
      </div>
      <TextArea label="Anything we should know? (optional)" error={e.notes?.message} {...register('notes')} />
    </div>
  );
}

export function ConfirmStep({ mission }: { mission?: MissionDTO }) {
  const { register, formState, control } = useFormContext<FormValues>();
  const v = useWatch({ control }) as FormValues;
  if (!v.cabin || !mission) return null;
  const tier = getTier(v.tier);
  const cabin = getCabin(v.cabin);
  const total = quoteTotalEur(v.tier, v.cabin, v.guests);

  const rows: [string, string][] = [
    ['Mission', `${mission.code} · ${formatDate(mission.launchDate)}`],
    ['Tier', tier.name],
    ['Cabin', cabin.name],
    ['Guests', String(v.guests)],
    ['Lead guest', `${v.firstName} ${v.lastName}`],
    ['Email', v.email],
    ['Phone', v.phone],
    ['Nationality', countryName(v.nationality)],
  ];

  return (
    <div className="flex flex-col gap-7">
      <dl className="divide-y divide-line rounded-2xl border hairline">
        {rows.map(([k, val]) => (
          <div key={k} className="flex items-baseline justify-between gap-6 px-5 py-3.5">
            <dt className="text-[13px] text-dim">{k}</dt>
            <dd className="truncate text-right text-[14px] text-ivory">{val}</dd>
          </div>
        ))}
      </dl>

      <dl className="flex flex-col gap-2 font-mono text-[12px]">
        <div className="flex justify-between text-mist">
          <dt>
            {tier.name} × {v.guests}
          </dt>
          <dd>{formatEur(tier.pricePerGuestEur * v.guests)}</dd>
        </div>
        <div className="flex justify-between text-mist">
          <dt>{cabin.name} supplement</dt>
          <dd>{cabin.supplementEur ? formatEur(cabin.supplementEur) : '—'}</dd>
        </div>
        <div className="mt-2 flex justify-between border-t hairline pt-3 text-[14px] text-ivory">
          <dt>Total</dt>
          <dd>{formatEur(total)}</dd>
        </div>
        <div className="flex justify-between text-sun">
          <dt>Refundable deposit due to hold (10%)</dt>
          <dd>{formatEur(depositFor(total))}</dd>
        </div>
      </dl>

      <div>
        <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-relaxed text-mist">
          <input
            type="checkbox"
            className="mt-1 size-4 shrink-0 cursor-pointer accent-[var(--color-sun)]"
            aria-describedby="acceptTerms-error"
            aria-invalid={!!formState.errors.acceptTerms || undefined}
            {...register('acceptTerms')}
          />
          <span>
            I understand this holds a cabin for 14 days pending medical clearance, and that the deposit is fully
            refundable until clearance. <span className="text-dim">(Demo: no payment is taken.)</span>
          </span>
        </label>
        <FieldError id="acceptTerms-error" message={formState.errors.acceptTerms?.message} />
      </div>
    </div>
  );
}
