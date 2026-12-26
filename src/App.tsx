import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { GALLEY_FOOD_DATABASE, WORKOUT_TEMPLATES } from './data/equipmentMap';
import { KB_SESSIONS, kbSession } from './data/kettlebells';
import type { KbGroup, KbSession } from './data/kettlebells';
import type { EquipmentItem, SessionId } from './data/equipmentMap';
import { AISLES, ALLERGENS, HEALTH_NOTE, KEEP_TEXT, SUPPLEMENTS, SUPPLEMENT_SAFETY } from './data/menus';
import type { MenuChoice } from './data/menus';
import { Icon } from './components/Art';
import { MoveDemo, Player, hasDemo, stepsFor } from './components/MoveDemo';
import { filmOfSession } from './lib/moves';
import type { IconName } from './components/Art';
import { BookletPage, BookletSheet, PrintableBooklet, pagesIn, sidesOf } from './components/Booklet';
import type { BookletProps, Volume } from './components/Booklet';
import { LogoMark, Wordmark } from './components/Logo';
import { PhotoPrompt, PhotosPanel } from './components/Photos';
import { Welcome } from './components/Welcome';
import {
  EQUIPMENT_OPTIONS, LIMITS, ROTATIONS, ROTATION_KEYS, WEEKDAYS, buildSchedule, calcTargets,
  KB_LOG, cleanNumber, currentDay, dailyPlan, dayTimes, emptySets, formatDate, homeCircuitDays, isHome, isIsoDate, lastSets, loadData, makeBackup, mealText, menuForDay,
  movementsFor, nextBlockPhotos, parseBackup, planLabel, portionText, sanitiseProfile, saveData, shoppingList, todayIso
} from './lib/engine';
import type {
  AppData, DayPlan, GalleyLogs, LogKey, Macros, Movement, Photos, PlanType, PlanStep, ScaledMeal, SessionLog, SetEntry, Targets, Track, UserProfile,
  WorkoutLogs
} from './lib/engine';

type Tab = 'today' | 'plan' | 'settings' | 'booklet';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'today', label: 'Today', icon: 'train' },
  { id: 'plan', label: 'Plan', icon: 'calendar' },
  { id: 'settings', label: 'Me', icon: 'setup' }
];

const num = (v: number): string => v.toLocaleString('en-GB');
type Patch = (p: Partial<UserProfile>) => void;

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      {title && <h2 className="mb-4 text-2xl sm:text-3xl">{title}</h2>}
      {children}
    </section>
  );
}

/** A closed section that opens when tapped, for anything people need only now and then. */
function More({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="more card" open={open}>
      <summary className="flex min-h-[64px] cursor-pointer items-center justify-between gap-4 px-5 text-lg font-semibold sm:px-6">
        {title}
        <Icon name="right" className="chevron h-5 w-5 shrink-0" />
      </summary>
      <div className="px-5 pb-6 pt-1 sm:px-6">{children}</div>
    </details>
  );
}

function Button({
  children, onClick, kind = 'plain', icon, label
}: {
  children?: ReactNode;
  onClick: () => void;
  kind?: 'main' | 'plain';
  icon?: IconName;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded px-5 py-2 font-semibold ${
        kind === 'main' ? 'bg-amber text-carbon hover:bg-white' : 'bg-raised text-white hover:bg-rail'
      }`}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

function Choice<T extends string | number>({
  options, value, onChange, label
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o.id)}
          type="button"
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
          className={`min-h-[48px] rounded px-4 py-2 font-semibold ${
            o.id === value ? 'bg-amber text-carbon' : 'bg-raised text-white hover:bg-rail'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Keeps what you type while you type it, and only saves values inside the limits. */
function NumberField({
  label, value, limits, onChange, step = 1
}: {
  label: string;
  value: number;
  limits: readonly [number, number];
  onChange: (v: number) => void;
  step?: number;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);

  const parsed = Number(text);
  const valid = text.trim() !== '' && parsed >= limits[0] && parsed <= limits[1];
  return (
    <label className="block text-dim">
      <span className="mb-1 block">{label}</span>
      <input
        className="field"
        inputMode={step < 1 ? 'decimal' : 'numeric'}
        value={text}
        aria-invalid={!valid}
        onChange={(e) => {
          const next = cleanLong(e.target.value, step < 1);
          setText(next);
          const n = Number(next);
          if (next !== '' && !next.endsWith('.') && n >= limits[0] && n <= limits[1]) onChange(n);
        }}
        onBlur={() => {
          if (!valid) setText(String(value));
        }}
      />
      {!valid && (
        <span className="mt-1 block text-amber">
          Enter {num(limits[0])} to {num(limits[1])}
        </span>
      )}
    </label>
  );
}

const cleanLong = (raw: string, decimals: boolean): string => {
  const s = raw.replace(',', '.').replace(decimals ? /[^\d.]/g : /\D/g, '');
  const [a, b] = s.split('.');
  return (b === undefined ? a : `${a}.${b.slice(0, 1)}`).slice(0, 6);
};

/** Four large taps instead of a number box; the exact figure stays editable in Settings. */
const STEP_LEVELS = [
  { id: 4000, label: 'Sitting: 4,000' },
  { id: 8000, label: 'Mixed: 8,000' },
  { id: 12000, label: 'On my feet: 12,000' },
  { id: 16000, label: 'Always moving: 16,000' }
];

const GYMS: { id: string; label: string; kit: EquipmentItem[] }[] = [
  { id: 'full', label: 'Full gym', kit: ['barbell_rack', 'dumbbells', 'kettlebells', 'cables', 'leg_machines', 'upper_machines', 'pullup_dip', 'bands_bodyweight'] },
  { id: 'basic', label: 'Dumbbells, kettlebells and bench', kit: ['dumbbells', 'kettlebells', 'bands_bodyweight'] },
  { id: 'kb', label: 'Kettlebells only', kit: ['kettlebells', 'bands_bodyweight'] },
  { id: 'none', label: 'Bands or bodyweight', kit: ['bands_bodyweight'] }
];
const gymId = (kit: EquipmentItem[]): string =>
  GYMS.find((g) => g.kit.length === kit.length && g.kit.every((k) => kit.includes(k)))?.id ?? '';

/** The first choice: a rotation, or a normal week at home. */
function PlanTypeField({ profile, patch }: { profile: UserProfile; patch: Patch }) {
  const options: { id: PlanType; title: string; text: string }[] = [
    { id: 'away', title: 'I work away', text: 'A plan built around your rota, for work and for home.' },
    { id: 'home', title: 'I live at home', text: 'A full 70-day plan on the days you choose.' }
  ];
  return (
    <div role="group" aria-label="Type of plan" className="grid gap-3 sm:grid-cols-2">
      {options.map((o) => {
        const on = profile.planType === o.id;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => patch({ planType: o.id })}
            className={`flex min-h-[84px] items-center gap-4 rounded border-2 p-4 text-left ${on ? 'border-amber bg-plate' : 'border-rail hover:border-white'}`}
          >
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${on ? 'border-amber bg-amber text-carbon' : 'border-dim'}`}>
              {on && <Icon name="check" className="h-4 w-4" />}
            </span>
            <span>
              <span className="block text-lg font-semibold">{o.title}</span>
              <span className="block text-sm text-dim">{o.text}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function StartDateField({ profile, patch }: { profile: UserProfile; patch: Patch }) {
  return (
    <label className="block max-w-sm text-dim">
      <span className="mb-1 block">Day 1 of your 70 days</span>
      <input
        type="date"
        className="field"
        value={profile.startDate}
        onChange={(e) => {
          if (isIsoDate(e.target.value)) patch({ startDate: e.target.value });
        }}
      />
      <span className="mt-1 block text-sm">{profile.startDate === todayIso() ? 'Starts today.' : `Starts ${formatDate(profile.startDate, true)}.`}</span>
    </label>
  );
}

/** Home plan: which weekdays, and what time. */
function HomeWeekFields({ profile, patch }: { profile: UserProfile; patch: Patch }) {
  const n = profile.trainDays.length;
  const toggle = (d: number) => {
    const next = profile.trainDays.includes(d) ? profile.trainDays.filter((x) => x !== d) : [...profile.trainDays, d].sort((a, b) => a - b);
    if (next.length >= 2 && next.length <= 6) patch({ trainDays: next });
  };
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-dim">Which days will you train? Pick 2 to 6.</p>
        <div role="group" aria-label="Training days" className="grid grid-cols-7 gap-1.5">
          {WEEKDAYS.map((w, d) => (
            <button
              key={w}
              type="button"
              aria-label={w}
              aria-pressed={profile.trainDays.includes(d)}
              onClick={() => toggle(d)}
              className={`min-h-[52px] rounded text-sm font-semibold ${profile.trainDays.includes(d) ? 'bg-amber text-carbon' : 'bg-raised text-white hover:bg-rail'}`}
            >
              {w.slice(0, 3)}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-dim">
          {n} days: {n <= 3 ? 'full-body workouts, so every muscle is trained each week.' : 'chest, legs, shoulders, back and core in turn.'}
        </p>
      </div>
      <div className="grid max-w-sm grid-cols-2 gap-3">
        {(
          [
            ['Wake up', 'wakeTime'],
            ['Train at', 'trainTime']
          ] as const
        ).map(([label, key]) => (
          <label key={key} className="block text-dim">
            <span className="mb-1 block">{label}</span>
            <input
              type="time"
              className="field"
              value={profile[key]}
              onChange={(e) => {
                if (e.target.value) patch({ [key]: e.target.value });
              }}
            />
          </label>
        ))}
      </div>
      <StartDateField profile={profile} patch={patch} />
    </div>
  );
}

/** Home plan: steps and gym. */
function HomeGymFields({ profile, patch }: { profile: UserProfile; patch: Patch }) {
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-1 text-dim">Your average daily steps</p>
        <p className="mb-3 text-sm text-dim">Check your phone's health app or your watch. Not sure? Tap the closest.</p>
        <div className="max-w-[180px]">
          <NumberField label="Steps a day" value={profile.homeSteps} limits={LIMITS.homeSteps} onChange={(homeSteps) => patch({ homeSteps })} />
        </div>
        <div className="mt-3">
          <Choice<number> label="Typical steps" value={profile.homeSteps} options={STEP_LEVELS} onChange={(homeSteps) => patch({ homeSteps })} />
        </div>
      </div>
      <div>
        <p className="mb-2 text-dim">What will you train with?</p>
        <Choice<string> label="Your gym" value={gymId(profile.homeEquipment)} options={GYMS} onChange={(id) => patch({ homeEquipment: GYMS.find((g) => g.id === id)?.kit })} />
      </div>
    </div>
  );
}

function RotaFields({ profile, patch }: { profile: UserProfile; patch: Patch }) {
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-dim">Days at work, then days at home</p>
        <Choice label="Rotation" value={profile.rotation} options={ROTATION_KEYS.map((r) => ({ id: r, label: `${ROTATIONS[r].on} on, ${ROTATIONS[r].off} off` }))} onChange={(rotation) => patch({ rotation })} />
      </div>
      <label className="block max-w-sm text-dim">
        <span className="mb-1 block">First day of your current or next spell at work</span>
        <input
          type="date"
          className="field"
          value={profile.firstShift}
          onChange={(e) => {
            if (isIsoDate(e.target.value)) patch({ firstShift: e.target.value });
          }}
        />
      </label>
      <StartDateField profile={profile} patch={patch} />
      {ROTATIONS[profile.rotation].off >= 7 && (
        <label className="flex min-h-[44px] items-center gap-3">
          <input type="checkbox" className="h-6 w-6 accent-amber" checked={profile.leaveTraining} onChange={(e) => patch({ leaveTraining: e.target.checked })} />
          Plan some workouts while I am at home
        </label>
      )}
    </div>
  );
}

function BodyFields({ profile, patch }: { profile: UserProfile; patch: Patch }) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <NumberField label="Weight (kg)" value={profile.weightKg} limits={LIMITS.weightKg} step={0.1} onChange={(weightKg) => patch({ weightKg })} />
        <NumberField label="Height (cm)" value={profile.heightCm} limits={LIMITS.heightCm} onChange={(heightCm) => patch({ heightCm })} />
        <NumberField label="Age" value={profile.age} limits={LIMITS.age} onChange={(age) => patch({ age })} />
      </div>
      <div>
        <p className="mb-2 text-dim">Sex, for the calorie formula</p>
        <Choice<'male' | 'female'>
          label="Sex"
          value={profile.sex}
          options={[
            { id: 'male', label: 'Male' },
            { id: 'female', label: 'Female' }
          ]}
          onChange={(sex) => patch({ sex })}
        />
      </div>
      <div>
        <p className="mb-2 text-dim">What do you want most?</p>
        <Choice<UserProfile['goal']>
          label="Goal"
          value={profile.goal}
          options={[
            { id: 'recomp', label: 'Lose fat and build muscle' },
            { id: 'fat_loss', label: 'Lose fat faster' },
            { id: 'lean_bulk', label: 'Build muscle' }
          ]}
          onChange={(goal) => patch({ goal })}
        />
      </div>
    </div>
  );
}

function WorkFields({ profile, patch }: { profile: UserProfile; patch: Patch }) {
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-1 text-dim">Your average daily steps</p>
        <p className="mb-3 text-sm text-dim">Check your phone's health app or your watch. Not sure? Tap the closest.</p>
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="At work" value={profile.workSteps} limits={LIMITS.workSteps} onChange={(workSteps) => patch({ workSteps })} />
          <NumberField label="At home" value={profile.homeSteps} limits={LIMITS.homeSteps} onChange={(homeSteps) => patch({ homeSteps })} />
        </div>
        <div className="mt-3">
          <Choice<number> label="Typical steps at work" value={profile.workSteps} options={STEP_LEVELS} onChange={(workSteps) => patch({ workSteps })} />
        </div>
      </div>
      <div>
        <p className="mb-2 text-dim">Who makes your food on shift?</p>
        <Choice<UserProfile['cateringMode']>
          label="Meals on shift"
          value={profile.cateringMode}
          options={[
            { id: 'self_catered', label: 'I cook' },
            { id: 'employer_catered', label: 'Canteen or galley' }
          ]}
          onChange={(cateringMode) => patch({ cateringMode })}
        />
      </div>
      <div>
        <p className="mb-2 text-dim">Gym when you are away</p>
        <Choice<string> label="Gym when away" value={gymId(profile.workEquipment)} options={GYMS} onChange={(id) => patch({ workEquipment: GYMS.find((g) => g.id === id)?.kit })} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* First run: three short questions screens                            */
/* ------------------------------------------------------------------ */

function FirstRun({ profile, patch, onExit }: { profile: UserProfile; patch: Patch; onExit: () => void }) {
  const [step, setStep] = useState(0);
  const home = isHome(profile);
  const titles = ['Which plan suits you?', 'About you', home ? 'Your gym and steps' : 'Your shifts'];
  const go = (n: number) => {
    setStep(n);
    window.scrollTo(0, 0);
  };
  return (
    <div className="min-h-screen">
      <div className="flex items-center gap-3 p-5 lg:p-10">
        <LogoMark className="h-9" />
        <Wordmark className="h-[15px]" />
      </div>
      <main className="mx-auto w-full max-w-xl px-5 pb-12 pt-8 lg:flex lg:flex-col lg:justify-center lg:px-10">
        <div className="mb-3 flex gap-2" aria-hidden="true">
          {titles.map((t, i) => (
            <span key={t} className={`h-1 flex-1 ${i <= step ? 'bg-amber' : 'bg-rail'}`} />
          ))}
        </div>
        <p className="mb-6 text-sm text-dim">Question {step + 1} of 3</p>
        <h1 className="display mb-7 text-4xl lg:text-5xl">{titles[step]}</h1>
        {step === 0 && (
          <div className="space-y-8">
            <PlanTypeField profile={profile} patch={patch} />
            {home ? <HomeWeekFields profile={profile} patch={patch} /> : <RotaFields profile={profile} patch={patch} />}
          </div>
        )}
        {step === 1 && <BodyFields profile={profile} patch={patch} />}
        {step === 2 && (home ? <HomeGymFields profile={profile} patch={patch} /> : <WorkFields profile={profile} patch={patch} />)}
        <div className="mt-10 flex gap-3">
          <Button onClick={() => (step > 0 ? go(step - 1) : onExit())}>Back</Button>
          {step < 2 ? (
            <Button kind="main" onClick={() => go(step + 1)}>
              Next
            </Button>
          ) : (
            <Button kind="main" icon="check" onClick={() => {
              patch({ ready: true });
              window.scrollTo(0, 0);
            }}>
              Build my plan
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Today                                                               */
/* ------------------------------------------------------------------ */

/** Names people use, instead of the short codes in the printed logbook. */
const WORKOUT_NAME: Record<SessionId, string> = {
  chest_biceps: 'Chest and biceps',
  shoulders_triceps: 'Shoulders and triceps',
  back: 'Back',
  legs: 'Legs',
  core: 'Core',
  full_body: 'Full body'
};
const WORKOUT_SHORT = WORKOUT_NAME;
const WORKOUT_WORD: Record<SessionId, string> = { chest_biceps: 'Chest', shoulders_triceps: 'Delts', back: 'Back', legs: 'Legs', core: 'Core', full_body: 'Full' };
const PLACE = { shift: 'At work', leave: 'At home' } as const;

const isLogged = (s: SetEntry): boolean => s.reps !== '';

const restSeconds = (rest: string): number => {
  const n = parseFloat(rest);
  if (!n) return 90;
  return Math.round(/min/.test(rest) ? n * 60 : n);
};

/** "4 × 8–10" gives 8 to 10 reps; "3 × 30 sec" gives seconds. */
const target = (setsReps: string): { lo: number; hi: number; unit: string } => {
  const m = setsReps.match(/×\s*(\d+)(?:\s*[–-]\s*(\d+))?/);
  const lo = m ? Number(m[1]) : 10;
  const hi = m && m[2] ? Number(m[2]) : lo;
  return { lo, hi, unit: /sec/.test(setsReps) ? 'seconds' : /side/.test(setsReps) ? 'reps each side' : 'reps' };
};

const clock = (s: number): string => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function Stepper({ label, value, onChange, step, unit, empty }: { label: string; value: string; onChange: (v: string) => void; step: number; unit: string; empty?: string }) {
  const n = Number(value) || 0;
  const set = (v: number) => onChange(v <= 0 ? '' : String(Math.round(v * 10) / 10));
  return (
    <div className="flex items-center gap-3 rounded bg-plate p-3">
      <p className="w-16 shrink-0 font-semibold">{label}</p>
      <div className="flex flex-1 items-center gap-2">
        <button type="button" aria-label={`Less ${label}`} onClick={() => set(n - step)} className="grid h-14 w-14 shrink-0 place-items-center rounded bg-raised text-white hover:bg-rail">
          <Icon name="minus" className="h-6 w-6" />
        </button>
        <label className="min-w-0 flex-1 text-center">
          <span className="sr-only">{label}</span>
          <input
            inputMode="decimal"
            value={value}
            placeholder={empty ?? '0'}
            onChange={(e) => onChange(cleanNumber(e.target.value, true))}
            className="w-full bg-transparent text-center font-display text-4xl font-extrabold text-white placeholder:text-dim focus:outline-none"
          />
          <span className="block text-sm text-dim">{unit}</span>
        </label>
        <button type="button" aria-label={`More ${label}`} onClick={() => set(n + step)} className="grid h-14 w-14 shrink-0 place-items-center rounded bg-raised text-white hover:bg-rail">
          <Icon name="plus" className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}

const setText = (s: SetEntry): string => (s.kg ? `${s.kg} kg × ${s.reps}` : `${s.reps} reps`);
const volume = (sets: SetEntry[]): number => sets.filter(isLogged).reduce((n, s) => n + (Number(s.kg) || 0) * (Number(s.reps) || 0), 0);
const repTotal = (sets: SetEntry[]): number => sets.filter(isLogged).reduce((n, s) => n + (Number(s.reps) || 0), 0);

/** Previous and today side by side, one row per set. */
function SetTable({ planned, today, prev, current }: { planned: number; today: SetEntry[]; prev: SetEntry[]; current?: number }) {
  const rows = Math.max(planned, today.filter(isLogged).length, prev.length);
  const kg = (e?: SetEntry) => (e && isLogged(e) ? (e.kg ? `${e.kg} kg` : 'Body') : '–');
  const reps = (e?: SetEntry) => (e && isLogged(e) ? e.reps : '–');
  const cell = 'border border-white/10 px-2 py-1.5';
  return (
    <table className="mt-3 w-full border-collapse text-center text-sm tabular-nums">
      <thead>
        <tr>
          <th className={`${cell} border-t-0 border-l-0`} />
          <th colSpan={2} className={`${cell} bg-raised font-semibold text-dim`}>Previous</th>
          <th colSpan={2} className={`${cell} bg-raised font-semibold text-amber`}>Today</th>
        </tr>
        <tr className="text-dim">
          <th className={`${cell} text-left font-semibold`}>Set</th>
          <th className={`${cell} font-normal`}>Weight</th>
          <th className={`${cell} font-normal`}>Reps</th>
          <th className={`${cell} font-normal`}>Weight</th>
          <th className={`${cell} font-normal`}>Reps</th>
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: rows }, (_, i) => (
          <tr key={i} className={i === current ? 'bg-amber/10' : ''}>
            <td className={`${cell} text-left font-semibold`}>{i + 1}</td>
            <td className={`${cell} text-dim`}>{kg(prev[i])}</td>
            <td className={`${cell} text-dim`}>{reps(prev[i])}</td>
            <td className={`${cell} font-semibold`}>{kg(today[i])}</td>
            <td className={`${cell} font-semibold`}>{reps(today[i])}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Every exercise with its sets, against the last time it was done. */
function Summary({
  moves, log, history, onEdit, onClose
}: {
  moves: Movement[];
  log: SessionLog;
  history: (name: string) => ReturnType<typeof lastSets>;
  onEdit: () => void;
  onClose: () => void;
}) {
  const rows = moves.map((m) => {
    const sets = (log.sets[m.name] ?? []).filter(isLogged);
    const last = history(m.name);
    const prev = last?.sets.filter(isLogged) ?? [];
    const now = volume(sets) || repTotal(sets);
    const then = volume(prev) || repTotal(prev);
    const verdict = !sets.length ? 'Not done' : !prev.length ? 'First time' : now > then ? 'Beat last time' : now === then ? 'Matched last time' : 'Below last time';
    return { m, sets, prev, last, verdict };
  });
  const beaten = rows.filter((r) => r.verdict === 'Beat last time').length;
  const total = rows.reduce((n, r) => n + volume(r.sets), 0);
  return (
    <div className="mx-auto w-full max-w-md flex-1 px-5 pb-10">
      <div className="mt-2 flex items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-amber text-carbon">
          <Icon name="check" className="h-8 w-8" />
        </span>
        <div>
          <h2 className="display text-3xl">Workout done</h2>
          <p className="text-dim">
            {total > 0 ? `${num(Math.round(total))} kg lifted in total` : 'Saved'}
            {beaten > 0 ? ` · beat last time on ${beaten} of ${rows.length}` : ''}
          </p>
        </div>
      </div>
      <ul className="mt-6 space-y-3">
        {rows.map(({ m, sets, prev, last, verdict }) => (
          <li key={m.name} className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold leading-tight">{m.name}</p>
              <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-semibold ${verdict === 'Beat last time' ? 'bg-amber text-carbon' : 'bg-raised text-dim'}`}>{verdict}</span>
            </div>
            <SetTable planned={m.sets} today={sets} prev={prev} />
            {last && <p className="mt-1 text-xs text-dim">Previous: {formatDate(last.iso)}</p>}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-dim">Hit the top of the rep range on every set? Add 2.5 kg next time. The app will suggest it for you.</p>
      <div className="mt-5 flex gap-3">
        <button type="button" onClick={onEdit} className="min-h-[56px] flex-1 rounded bg-raised font-semibold hover:bg-rail">
          Change sets
        </button>
        <button type="button" onClick={onClose} className="min-h-[56px] flex-[2] rounded bg-amber font-bold text-carbon hover:bg-white">
          Back to today
        </button>
      </div>
    </div>
  );
}

/** A button that opens a looping animation of the movement, with its coaching cue. */
function WatchHow({ name, cue, text = 'Watch how' }: { name: string; cue?: string; text?: string }) {
  const [open, setOpen] = useState(false);
  if (!hasDemo(name)) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="mt-2 inline-flex min-h-[40px] items-center gap-2 rounded bg-raised px-3 text-sm font-semibold text-amber hover:bg-rail">
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path d="M8 5v14l11-7z" fill="currentColor" />
        </svg>
        {text}
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label={`How to do ${name}`} className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 sm:items-center">
          <div className="max-h-[92svh] w-full max-w-md overflow-y-auto rounded bg-plate p-4">
            <div className="mb-3 flex items-start justify-between gap-3">
              <h3 className="display text-2xl leading-tight">{name}</h3>
              <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] shrink-0 rounded bg-raised px-4 font-semibold hover:bg-rail">
                Close
              </button>
            </div>
            <MoveDemo name={name} className="w-full" hint />
            {stepsFor(name).length > 0 ? (
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-dim">
                {stepsFor(name).map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
            ) : (
              cue && <p className="mt-3 text-dim">{cue}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

const short = (move: string) => move.replace('Kettlebell ', '');

/** The movements of a session, each with its reps, cue and demo. */
function KbMoves({ session }: { session: KbSession }) {
  return (
    <ol className="space-y-2">
      {session.items.map((x, i) => (
        <li key={x.move} className="rounded bg-raised p-3">
          <p className="flex items-baseline justify-between gap-3 font-semibold">
            <span>
              {i + 1}. {short(x.move)}
            </span>
            <span className="shrink-0 text-amber">{x.reps}</span>
          </p>
          <p className="text-sm text-dim">{x.cue}</p>
          <div className="flex flex-wrap gap-2">
            <WatchHow name={x.move} />
            {x.or && <WatchHow name={x.or} text={`Easier: ${short(x.or).toLowerCase()}`} />}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Plays a whole session from start to finish. */
function SessionFilm({ session, left = false, className, hint }: { session: KbSession; left?: boolean; className?: string; hint?: boolean }) {
  const film = useMemo(() => filmOfSession(session, left), [session, left]);
  return <Player key={`${session.id}${left}`} film={film} label={session.name} className={className} hint={hint} />;
}

/** Every session, to read, watch or do. */
function KbLibrary({ onPick, now }: { onPick: (s: KbSession) => void; now?: string }) {
  const groups: [KbGroup, string][] = [
    ['Foundation', 'Start here. Learn the six basics.'],
    ['Circuits', 'Five exercises with a short rest after each.'],
    ['Flows', 'Five moves joined up. The bell stays off the floor.'],
    ['Timed', 'Follow the clock.']
  ];
  return (
    <div className="space-y-5">
      {groups.map(([g, text]) => (
        <div key={g}>
          <p className="font-semibold">{g}</p>
          <p className="mb-2 text-sm text-dim">{text}</p>
          <ul className="space-y-2">
            {KB_SESSIONS.filter((x) => x.group === g).map((x) => (
              <li key={x.id}>
                <button type="button" onClick={() => onPick(x)} className={`flex min-h-[60px] w-full items-center gap-3 rounded border-2 p-3 text-left ${x.id === now ? 'border-amber bg-carbon' : 'border-transparent bg-raised hover:bg-rail'}`}>
                  <span className="flex-1">
                    <span className="block font-semibold leading-tight">{x.name}</span>
                    <span className="block text-sm text-dim">{x.minutes} minutes</span>
                  </span>
                  <Icon name="right" className="h-5 w-5 shrink-0 text-dim" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Runs a kettlebell session: timed parts count down, rep parts wait for you to tap. */
function KbRunner({ session, early, done, onDone, onClose }: { session: KbSession; early: boolean; done: boolean; onDone: () => void; onClose: () => void }) {
  const [least, most] = session.rounds;
  const [rounds, setRounds] = useState(early ? least : most);
  const blocks = useMemo(() => session.plan(rounds), [session, rounds]);
  /** Block being done and when it began. */
  const [at, setAt] = useState<{ i: number; from: number } | null>(null);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [finished, setFinished] = useState(done);
  const [show, setShow] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const finish = () => {
    setFinished(true);
    onDone();
  };
  const go = (i: number, from = Date.now()) => {
    if (i >= blocks.length) finish();
    else {
      setAt({ i, from });
      setNow(Date.now());
      setShow('');
      if (!at) box.current?.scrollTo(0, 0);
      if ('vibrate' in navigator) navigator.vibrate?.(blocks[i].moves.length ? [250] : [100, 80, 100]);
    }
  };
  useEffect(() => {
    if (!at || pausedAt || finished) return;
    const t = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(t);
  }, [at, pausedAt, finished]);
  useEffect(() => {
    if (!at || pausedAt || finished) return;
    // Catch up if the phone was asleep, but stop at the first part that needs a tap.
    let { i, from } = at;
    while (i < blocks.length && blocks[i].secs > 0 && now - from >= blocks[i].secs * 1000) {
      from += blocks[i].secs * 1000;
      i++;
    }
    if (i !== at.i) go(i, i < blocks.length && blocks[i].secs === 0 ? now : from);
  }, [now]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const block = at ? blocks[at.i] : null;
  const next = at ? blocks[at.i + 1] : null;
  const resting = block !== null && block.moves.length === 0;
  const source = resting ? next : block;
  const options = source?.moves ?? [];
  const pick = options.some((x) => x.move === show) ? show : source?.flow ? '' : options[0]?.move ?? '';
  const spent = at ? Math.max(0, Math.floor(((pausedAt ?? now) - at.from) / 1000)) : 0;
  const total = Math.max(...blocks.map((x) => x.round ?? 0));
  const roundText = source?.round ? (session.group === 'Foundation' ? `Set ${source.round} of 3` : `Round ${source.round} of ${total}`) : `${(at?.i ?? 0) + 1} of ${blocks.length}`;
  const cue = session.items.find((x) => x.move === pick)?.cue;

  return (
    <div ref={box} role="dialog" aria-modal="true" aria-label={session.name} className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-carbon text-white">
      <div className="flex items-center justify-between px-5 pb-3 pt-[max(12px,env(safe-area-inset-top))]">
        <button type="button" onClick={onClose} className="min-h-[44px] pr-4 font-semibold text-dim hover:text-white">
          Close
        </button>
        <p className="font-semibold">Kettlebells</p>
        {finished || !at ? (
          <span className="w-16" />
        ) : (
          <button type="button" onClick={finish} className="min-h-[44px] rounded bg-raised px-4 font-semibold text-amber hover:bg-rail">
            Finished
          </button>
        )}
      </div>
      <div className="mx-auto w-full max-w-md flex-1 px-5 pb-10">
        {finished ? (
          <div className="pt-10 text-center">
            <span className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-full bg-amber text-carbon">
              <Icon name="check" className="h-10 w-10" />
            </span>
            <h2 className="display text-4xl">Session done</h2>
            <p className="mt-3 text-dim">Saved. Now eat, and drink plenty of water.</p>
            <button type="button" onClick={onClose} className="mt-8 min-h-[60px] w-full rounded bg-amber text-lg font-bold text-carbon hover:bg-white">
              Back
            </button>
          </div>
        ) : !block ? (
          <>
            <h2 className="display mt-4 text-3xl">{session.name}</h2>
            <p className="mt-2 text-lg font-semibold text-amber">{session.minutes} minutes</p>
            <SessionFilm session={session} className="mt-4" hint />
            <ol className="mt-5 list-decimal space-y-1 pl-5">
              {session.how.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
            <h3 className="mb-2 mt-6 text-xl">Warm up for 5 minutes</h3>
            <ul className="space-y-2">
              {session.warmup.map((m) => (
                <li key={m} className="flex items-center justify-between gap-3 rounded bg-raised px-3 pb-2">
                  <span className="pt-2 font-semibold">{m}</span>
                  <WatchHow name={m} text="Watch" />
                </li>
              ))}
            </ul>
            <h3 className="mb-2 mt-6 text-xl">The moves</h3>
            <KbMoves session={session} />
            <h3 className="mb-1 mt-6 text-xl">Choosing your bell</h3>
            <p className="text-dim">{session.bell}</p>
            {session.note && <p className="mt-2 text-dim">{session.note}</p>}
            {least !== most && (
              <div className="mt-6">
                <p className="mb-2 font-semibold">{session.id === 'timed3' ? 'Minutes' : 'Rounds'}</p>
                <Choice<number> label="Rounds" value={rounds} options={(session.id === 'timed3' ? [20, 25, 30] : [least, most]).map((n) => ({ id: n, label: String(n) }))} onChange={setRounds} />
              </div>
            )}
            <button type="button" onClick={() => go(0)} className="mt-6 min-h-[64px] w-full rounded bg-amber text-xl font-bold text-carbon hover:bg-white">
              Start
            </button>
          </>
        ) : (
          <div className="text-center">
            <p className="text-dim">{resting ? `Next: ${roundText.toLowerCase()}` : roundText}</p>
            {block.secs > 0 && <p className="display mt-2 text-7xl tabular-nums">{clock(Math.max(0, block.secs - spent))}</p>}
            <h2 className={`mt-2 text-2xl leading-tight ${resting ? 'text-dim' : ''}`}>
              {resting ? block.text : block.flow || block.secs > 0 ? block.text : short(options[0].move)}
            </h2>
            {!resting && !block.flow && block.secs === 0 && <p className="mt-1 text-xl font-semibold text-amber">{block.text}</p>}
            {resting && source && <p className="mt-1 font-semibold">{source.flow ? source.text : short(options[0]?.move ?? '')}</p>}
            {options.length > 1 && (
              <div role="group" aria-label="Show a movement" className="mt-3 flex flex-wrap justify-center gap-2">
                {source?.flow && (
                  <button type="button" aria-pressed={pick === ''} onClick={() => setShow('')} className={`min-h-[44px] rounded px-3 text-sm font-semibold ${pick === '' ? 'bg-amber text-carbon' : 'bg-raised hover:bg-rail'}`}>
                    Whole flow
                  </button>
                )}
                {options.map((x) => (
                  <button key={x.move} type="button" aria-pressed={x.move === pick} onClick={() => setShow(x.move)} className={`min-h-[44px] rounded px-3 text-sm font-semibold ${x.move === pick ? 'bg-amber text-carbon' : 'bg-raised hover:bg-rail'}`}>
                    {short(x.move)} · {x.reps}
                  </button>
                ))}
              </div>
            )}
            <div className="mx-auto mt-3 w-full max-w-[340px]">
              {pick === '' ? <SessionFilm session={session} left={source?.side === 'left'} /> : <MoveDemo name={pick} left={source?.side === 'left'} />}
            </div>
            {cue && !resting && <p className="text-dim">{cue}</p>}
            <div className="mt-4 h-1.5 rounded-full bg-rail">
              <div className="h-1.5 rounded-full bg-amber" style={{ width: `${((at?.i ?? 0) / blocks.length) * 100}%` }} />
            </div>
            <div className="mt-5 flex gap-3">
              {block.secs > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (pausedAt) {
                      const gap = Date.now() - pausedAt;
                      setAt((x) => x && { ...x, from: x.from + gap });
                      setPausedAt(null);
                      setNow(Date.now());
                    } else setPausedAt(Date.now());
                  }}
                  className="min-h-[60px] flex-1 rounded bg-raised font-semibold hover:bg-rail"
                >
                  {pausedAt ? 'Carry on' : 'Pause'}
                </button>
              )}
              {(resting || block.secs === 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setPausedAt(null);
                    go((at?.i ?? 0) + 1);
                  }}
                  className="min-h-[60px] flex-[2] rounded bg-amber text-lg font-bold text-carbon hover:bg-white"
                >
                  {resting ? 'Skip rest' : 'Done'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Full-screen, one set at a time: do the set, tap Done, rest, repeat. */
function Workout({
  title, moves, log, history, onLog, onClose
}: {
  title: string;
  moves: Movement[];
  log: SessionLog;
  history: (name: string) => ReturnType<typeof lastSets>;
  onLog: (log: SessionLog) => void;
  onClose: () => void;
}) {
  const setsOf = (m: Movement): SetEntry[] => log.sets[m.name] ?? emptySets();
  const countOf = (m: Movement): number => Math.min(m.sets, setsOf(m).filter(isLogged).length);
  const firstOpen = moves.findIndex((m) => countOf(m) < m.sets);
  const [ex, setEx] = useState(firstOpen < 0 ? 0 : firstOpen);
  const [restUntil, setRestUntil] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [finished, setFinished] = useState(log.done);

  const move = moves[ex];
  const sets = setsOf(move);
  const setIdx = Math.min(countOf(move), move.sets - 1);
  const exDone = countOf(move) >= move.sets;
  const goal = target(move.setsReps);
  const last = history(move.name);

  /** Last time's matching set, plus one rep, or 2.5 kg more once the top of the rep range was reached. */
  const lastSet = last?.sets.filter(isLogged)[setIdx] ?? null;
  const beat = (l: SetEntry): SetEntry => {
    const r = Number(l.reps) || goal.lo;
    if (l.kg && r >= goal.hi) return { kg: String(Math.round((Number(l.kg) + 2.5) * 10) / 10), reps: String(goal.lo) };
    return { kg: l.kg, reps: String(Math.min(goal.hi, r + 1)) };
  };
  const suggest = (): SetEntry => {
    if (lastSet) return beat(lastSet);
    const prev = setIdx > 0 ? sets[setIdx - 1] : null;
    return { kg: prev?.kg || '', reps: String(goal.lo) };
  };
  const [draft, setDraft] = useState<SetEntry>(suggest);
  useEffect(() => setDraft(suggest()), [ex, setIdx]); // eslint-disable-line react-hooks/exhaustive-deps

  const left = restUntil ? Math.max(0, Math.ceil((restUntil - now) / 1000)) : 0;
  useEffect(() => {
    if (!restUntil) return;
    const t = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(t);
  }, [restUntil]);
  useEffect(() => {
    if (restUntil && left === 0) {
      setRestUntil(null);
      if ('vibrate' in navigator) navigator.vibrate?.([200, 100, 200]);
    }
  }, [left, restUntil]);

  const finish = () => {
    onLog({ ...log, done: true });
    setRestUntil(null);
    setFinished(true);
  };

  const doneSet = () => {
    if (draft.reps === '') return;
    const next = sets.map((s, i) => (i === setIdx ? draft : s));
    const allDone = moves.every((m) => (m === move ? next : setsOf(m)).filter(isLogged).length >= m.sets);
    onLog({ ...log, done: allDone || log.done, sets: { ...log.sets, [move.name]: next } });
    if (allDone) {
      setFinished(true);
      return;
    }
    if (setIdx + 1 >= move.sets) {
      const following = moves.findIndex((m, i) => i > ex && countOf(m) < m.sets);
      const any = following >= 0 ? following : moves.findIndex((m) => m !== move && countOf(m) < m.sets);
      if (any >= 0) setEx(any);
    }
    setNow(Date.now());
    setRestUntil(Date.now() + restSeconds(move.rest) * 1000);
  };

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-carbon text-white">
      <div className="sticky top-0 z-10 bg-carbon px-5 pb-3 pt-[max(12px,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between">
          <button type="button" onClick={onClose} className="min-h-[44px] pr-4 font-semibold text-dim hover:text-white">
            Close
          </button>
          <p className="font-semibold">{title}</p>
          {finished ? (
            <span className="w-16" />
          ) : (
            <button type="button" onClick={finish} className="min-h-[44px] rounded bg-raised px-4 font-semibold text-amber hover:bg-rail">
              Finished
            </button>
          )}
        </div>
        <div className="mt-2 flex gap-1">
          {moves.map((m, i) => (
            <button
              key={m.name}
              type="button"
              aria-label={`Go to ${m.name}`}
              onClick={() => {
                setEx(i);
                setRestUntil(null);
                setFinished(false);
              }}
              className="flex-1 py-2"
            >
              <span className={`block h-1.5 rounded-full ${countOf(m) >= m.sets ? 'bg-amber' : i === ex && !finished ? 'bg-white' : 'bg-rail'}`} />
            </button>
          ))}
        </div>
        {!finished && (
          <p className="text-sm text-dim">
            Exercise {ex + 1} of {moves.length}
          </p>
        )}
      </div>

      {finished ? (
        <Summary moves={moves} log={log} history={history} onEdit={() => setFinished(false)} onClose={onClose} />
      ) : restUntil ? (
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-5 pb-10 text-center">
          <p className="text-lg text-dim">Rest</p>
          <p className="display my-2 text-8xl tabular-nums">
            {clock(left)}
          </p>
          <p className="text-dim">
            Next: {move.name}, set {Math.min(countOf(move) + 1, move.sets)} of {move.sets}
          </p>
          <div className="mt-8 flex w-full gap-3">
            <button type="button" onClick={() => setRestUntil((t) => (t ?? Date.now()) + 30000)} className="min-h-[56px] flex-1 rounded bg-raised font-semibold hover:bg-rail">
              +30 sec
            </button>
            <button type="button" onClick={() => setRestUntil(null)} className="min-h-[56px] flex-[2] rounded bg-amber font-bold text-carbon hover:bg-white">
              Skip rest
            </button>
          </div>
        </div>
      ) : (
        <div className="mx-auto w-full max-w-md flex-1 px-5 pb-10">
          <h2 className="display text-3xl leading-tight">{move.name}</h2>
          {move.detail && <p className="mt-1 text-dim">{move.detail}</p>}
          <MoveDemo name={move.name} className="mx-auto mt-3 w-full max-w-sm" />
          <p className="mt-3 text-dim">{move.cue || 'Lower the weight slowly, for 2 to 3 seconds.'}</p>

          {exDone ? (
            <div className="mt-6 rounded border border-amber p-4">
              <p className="font-semibold">All {move.sets} sets done.</p>
              <SetTable planned={move.sets} today={sets} prev={last?.sets.filter(isLogged) ?? []} />
            </div>
          ) : (
            <>
              <p className="mt-6 text-xl font-semibold">
                Set {setIdx + 1} of {move.sets}
                <span className="font-normal text-dim">
                  {' '}
                  · aim for {goal.lo === goal.hi ? goal.lo : `${goal.lo} to ${goal.hi}`} {goal.unit}
                </span>
              </p>
              {last ? (
                <div className="mt-3 rounded border border-amber/60 bg-plate p-3">
                  <p className="text-sm text-dim">
                    Last time, {formatDate(last.iso)}: {last.sets.filter(isLogged).map(setText).join(', ')}
                  </p>
                  {lastSet && (
                    <p className="mt-1 font-semibold text-amber">
                      Beat set {setIdx + 1}: {setText(lastSet)} → try {setText(beat(lastSet))}
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-1 text-sm text-dim">First time doing this one. Pick a weight you could lift 2 more times at the end of the set.</p>
              )}
              <div className="mt-4 grid gap-2">
                <Stepper label="Weight" unit="kg" step={2.5} value={draft.kg} empty="–" onChange={(kg) => setDraft({ ...draft, kg })} />
                <Stepper label={goal.unit === 'seconds' ? 'Seconds' : 'Reps'} unit={goal.unit === 'seconds' ? 'sec' : 'reps'} step={1} value={draft.reps} onChange={(reps) => setDraft({ ...draft, reps: reps.split('.')[0] })} />
              </div>
              <button type="button" disabled={draft.reps === ''} onClick={doneSet} className="mt-5 min-h-[64px] w-full rounded bg-amber text-xl font-bold text-carbon hover:bg-white disabled:opacity-40">
                Done set
              </button>
              <p className="mt-3 text-center text-sm text-dim">Leave the weight blank for bodyweight. Rest {move.rest} after each set.</p>
              <SetTable planned={move.sets} today={sets} prev={last?.sets.filter(isLogged) ?? []} current={setIdx} />
            </>
          )}
          {ex < moves.length - 1 && (
            <button type="button" onClick={() => setEx(ex + 1)} className="mt-4 min-h-[48px] w-full rounded bg-raised font-semibold hover:bg-rail">
              {exDone ? 'Next exercise' : 'Skip to next exercise'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Calories, protein, carbs and fat of one meal, in four boxes. */
function MealMacros({ m, about = false }: { m: Macros; about?: boolean }) {
  const cells: [string, string][] = [
    [num(Math.round(m.kcal)), 'kcal'],
    [`${Math.round(m.protein)} g`, 'protein'],
    [`${Math.round(m.carbs)} g`, 'carbs'],
    [`${Math.round(m.fat)} g`, 'fat']
  ];
  return (
    <dl aria-label={about ? 'Aim for about' : 'In this meal'} className="grid grid-cols-4 gap-1 text-center">
      {cells.map(([value, name]) => (
        <div key={name} className="flex flex-col-reverse rounded bg-raised py-1.5">
          <dt className="text-xs text-dim">{name}</dt>
          <dd className="font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** One meal of the day, with a button to its recipe. */
function MealCard({ step, onMake }: { step: PlanStep; onMake: (m: ScaledMeal) => void }) {
  const meal = step.meal;
  const macros = meal ? meal.macros : step.aim;
  return (
    <li className="card p-3">
      <div className="flex items-start gap-3">
        <span className="w-14 shrink-0 rounded bg-carbon py-1 text-center font-semibold tabular-nums">{step.time}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-dim">{step.title}</p>
          {meal && <p className="text-lg font-semibold leading-tight">{meal.dish.name}</p>}
          {step.lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
        {meal && (
          <button type="button" onClick={() => onMake(meal)} aria-label={`How to make ${meal.dish.name}`} className="min-h-[44px] shrink-0 rounded bg-amber px-3 text-sm font-bold text-carbon hover:bg-white">
            How to make
          </button>
        )}
      </div>
      {meal && <p className="mt-3 text-dim">{mealText(meal)}</p>}
      {meal?.batch && <p className="mt-1 font-semibold text-amber">{meal.batch === 'first' ? 'Make two: this one and tomorrow’s.' : 'You made this one yesterday.'}</p>}
      {macros && (
        <div className="mt-3">
          {!meal && <p className="mb-1 text-sm text-dim">Aim for about</p>}
          <MealMacros m={macros} about={!meal} />
        </div>
      )}
      {step.supplements && (
        <details className="more mt-2">
          <summary className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-semibold text-dim">
            <Icon name="right" className="chevron h-4 w-4 shrink-0" /> Supplements
          </summary>
          <ul className="space-y-1 text-dim">
            {step.supplements.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

/** Full-screen recipe with the person's own amounts. */
function Recipe({ meal, onClose }: { meal: ScaledMeal; onClose: () => void }) {
  const main = meal.slot === 'Lunch' || meal.slot === 'Dinner';
  const [portions, setPortions] = useState(meal.batch === 'first' ? 2 : 1);
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const key = (e: { key: string }) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', key);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div role="dialog" aria-modal="true" aria-label={meal.dish.name} className="fixed inset-0 z-40 overflow-y-auto bg-carbon text-white">
      <div className="mx-auto max-w-md px-5 pb-12 pt-[max(12px,env(safe-area-inset-top))]">
        <button type="button" onClick={onClose} className="inline-flex min-h-[44px] items-center gap-1 pr-4 font-semibold text-amber">
          <Icon name="left" /> Back to my day
        </button>
        <h2 className="display mt-3 text-3xl">{meal.dish.name}</h2>
        <p className="mb-2 mt-4 text-sm text-dim">Each portion</p>
        <MealMacros m={meal.macros} />
        {main && (
          <div className="mt-6">
            <p className="mb-2 font-semibold">Portions to make</p>
            <Choice<number> label="Portions to make" value={portions} options={[1, 2].map((n) => ({ id: n, label: String(n) }))} onChange={setPortions} />
          </div>
        )}
        <h3 className="mb-2 mt-6 text-xl">What you need</h3>
        <ul className="divide-y divide-rail">
          {meal.items.map((i) => (
            <li key={i.food} className="py-2">
              {portionText(i.food, i.amount * portions)}
            </li>
          ))}
        </ul>
        {main && <p className="mt-2 text-sm text-dim">Weigh everything raw or dry{portions > 1 ? ', then split it evenly when it is cooked' : ''}.</p>}
        <h3 className="mb-2 mt-6 text-xl">What to do</h3>
        <ol className="space-y-3">
          {meal.dish.steps.map((x, i) => (
            <li key={x} className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-amber text-sm font-bold text-carbon">{i + 1}</span>
              <span className="pt-0.5">{x}</span>
            </li>
          ))}
        </ol>
        {meal.dish.keep && <p className="mt-6 rounded bg-raised p-4">{KEEP_TEXT[meal.dish.keep]}</p>}
        <p className="mt-6 text-sm text-dim">{ALLERGENS}</p>
      </div>
    </div>
  );
}

function TodayTab({
  profile, patch, day, today, targets, workouts, schedule, galleyLog, onGalley, onLog, onToday, picked
}: {
  profile: UserProfile;
  patch: Patch;
  day: DayPlan;
  today: string;
  targets: Targets;
  workouts: WorkoutLogs;
  schedule: DayPlan[];
  galleyLog: Record<string, number>;
  onGalley: (log: Record<string, number>) => void;
  onLog: (iso: string, session: LogKey, log: SessionLog) => void;
  onToday: () => void;
  picked: boolean;
}) {
  const [session, setSession] = useState<SessionId | null>(day.session);
  const [gym, setGym] = useState<'work' | 'home'>(day.gym);
  const [running, setRunning] = useState(false);
  const [kbRunning, setKbRunning] = useState(false);
  const [making, setMaking] = useState<ScaledMeal | null>(null);
  const [kbPick, setKbPick] = useState<KbSession | null>(null);
  const kb = kbPick ?? (day.kb != null ? kbSession(day.kb) : null);
  const kbDone = Boolean(workouts[day.iso]?.[KB_LOG]?.done);

  const log: SessionLog = (session && workouts[day.iso]?.[session]) || { done: false, sets: {} };
  const moves = session ? movementsFor(session, gym === 'work' ? profile.workEquipment : profile.homeEquipment, profile.jointFriendly, day.round) : [];
  const express = day.express && session === day.session;
  const setsPlanned = moves.reduce((n, m) => n + m.sets, 0);
  const setsLogged = moves.reduce((n, m) => n + Math.min(m.sets, (log.sets[m.name] ?? []).filter(isLogged).length), 0);

  const food = day.type === 'leave' ? targets.home : targets.work;
  const canteen = day.type === 'shift' && profile.cateringMode === 'employer_catered';
  const home = isHome(profile);
  const menu = menuForDay(profile, targets, day);
  const list = shoppingList(profile, targets, schedule.filter((d) => d.week === day.week));
  const isToday = day.iso === today;
  const times = dayTimes(profile, { type: day.type, express, kb: day.kb });
  const plan = dailyPlan(profile, targets, { type: day.type, express, kb: day.kb }, menu, Boolean(session), canteen);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        {picked && (
          <button type="button" onClick={onToday} className="mb-3 inline-flex min-h-[44px] items-center gap-1 font-semibold text-amber">
            <Icon name="left" /> Back to today
          </button>
        )}
        <p className="text-dim">
          {isToday ? 'Today' : day.weekday}, {formatDate(day.iso)} · Day {day.day} of 70
        </p>
        {!home && (
          <p className="mt-1 flex items-center gap-2 font-semibold">
            <span className={`h-2.5 w-2.5 rounded-full ${day.type === 'shift' ? 'bg-amber' : 'bg-steel'}`} />
            {PLACE[day.type]}
          </p>
        )}
      </header>

      {day.kb != null && times.kb && (
        <section className="card flex items-center justify-between gap-4 p-5">
          <div>
            <p className="text-dim">Kettlebells at {times.kb} · {kb?.minutes} minutes</p>
            <p className="text-xl font-semibold">{kb?.name}</p>
          </div>
          {kbDone ? (
            <p className="flex items-center gap-2 font-semibold text-amber">
              <Icon name="check" /> Done
            </p>
          ) : (
            <Button kind="main" onClick={() => setKbRunning(true)}>
              Start
            </Button>
          )}
        </section>
      )}
      <section className="card p-5 sm:p-6">
        {session ? (
          <>
            <p className="text-dim">Workout at {times.gym}</p>
            <h1 className="display mt-1 text-3xl sm:text-5xl">{WORKOUT_NAME[session]}</h1>
            <p className="mt-2 text-dim">
              {moves.length} exercises · about {express ? 35 : 55} minutes{express ? ' · short session before work' : ''}
            </p>
            {log.done ? (
              <div className="mt-5 flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-lg font-semibold text-amber">
                  <Icon name="check" /> Done
                </p>
                <Button onClick={() => setRunning(true)}>See my workout</Button>
              </div>
            ) : (
              <button type="button" onClick={() => setRunning(true)} className="mt-5 min-h-[64px] w-full rounded bg-amber text-xl font-bold text-carbon hover:bg-white">
                {setsLogged > 0 ? `Carry on (${setsLogged} of ${setsPlanned} sets)` : 'Start workout'}
              </button>
            )}
          </>
        ) : (
          <>
            <h1 className="display text-3xl sm:text-5xl">Rest day</h1>
            <p className="mt-2 text-dim">No workout. Hit your steps and eat to plan.</p>
          </>
        )}
      </section>

      <section>
        <h2 className="mb-1 text-2xl">{isToday ? 'Your day' : 'The day'}</h2>
        <p className="mb-4 text-dim">
          <span className="font-semibold text-white">{num(food.kcal)} kcal</span> · {food.protein} g protein · {food.carbs} g carbs · {food.fat} g fat
        </p>
        <ol className="space-y-3">
          {plan.map((step) => {
            if (step.kind === 'meal') return <MealCard key={step.title + step.time} step={step} onMake={setMaking} />;
            const open = step.kind === 'workout' || step.kind === 'kb';
            const body = (
              <div className="pb-4 pl-[68px] pr-2">
                {step.lines.map((l) => (
                  <p key={l} className="mb-1 text-dim">{l}</p>
                ))}
                {step.kind === 'kb' && step.moves && (
                  <>
                    <div className="mt-3">
                      {kb && <KbMoves session={kb} />}
                    </div>
                    {!kbDone && (
                      <button type="button" onClick={() => setKbRunning(true)} className="mt-3 min-h-[52px] w-full rounded bg-amber font-bold text-carbon hover:bg-white">
                        Start kettlebells
                      </button>
                    )}
                  </>
                )}
                {step.kind === 'workout' && session && (
                  <>
                    <ol className="mt-3 space-y-2">
                      {moves.map((m, i) => (
                        <li key={m.name} className="rounded bg-raised p-3">
                          <p className="font-semibold">
                            {i + 1}. {m.name}
                          </p>
                          <p className="text-sm text-dim">
                            {m.muscleGroup} · {m.setsReps} · rest {m.rest}
                          </p>
                          <WatchHow name={m.name} cue={m.cue} />
                          <SetTable planned={m.sets} today={log.sets[m.name] ?? []} prev={lastSets(workouts, day.iso, m.name)?.sets.filter(isLogged) ?? []} />
                        </li>
                      ))}
                    </ol>
                    {!log.done && (
                      <button type="button" onClick={() => setRunning(true)} className="mt-3 min-h-[52px] w-full rounded bg-amber font-bold text-carbon hover:bg-white">
                        Start workout
                      </button>
                    )}
                  </>
                )}
              </div>
            );
            const head = (
              <>
                <span className="relative z-10 w-14 shrink-0 rounded bg-carbon py-1 text-center font-semibold tabular-nums">{step.time}</span>
                <span className="flex-1 text-lg font-semibold">{step.title}</span>
              </>
            );
            if (!open) {
              return (
                <li key={step.title + step.time} className="card">
                  <div className="flex min-h-[56px] items-center gap-3 px-3 pt-3">{head}</div>
                  {body}
                </li>
              );
            }
            if (step.kind === 'workout' && !session) return null;
            return (
              <li key={step.title + step.time} className="card">
                <details className="more" open={step.kind === 'workout' || step.kind === 'kb'}>
                  <summary className="flex min-h-[60px] cursor-pointer items-center gap-3 px-3 py-2">
                    {head}
                    <Icon name="right" className="chevron h-5 w-5 shrink-0 text-dim" />
                  </summary>
                  {body}
                </details>
              </li>
            );
          })}
        </ol>
        {canteen && (
          <div className="mt-4">
            <GalleyLogger target={food} log={galleyLog} onChange={onGalley} />
          </div>
        )}
      </section>

      <div className="space-y-2">
        {list.length > 0 && (
          <More title="Shopping list for this week">
            <p className="mb-4 text-dim">Everything for every meal and snack you make this week. Check your cupboard before you buy.</p>
            <div className="space-y-5">
              {AISLES.map((aisle) => {
                const lines = list.filter((i) => i.aisle === aisle);
                return (
                  lines.length > 0 && (
                    <div key={aisle}>
                      <p className="font-semibold text-amber">{aisle}</p>
                      <ul className="divide-y divide-rail">
                        {lines.map((i) => (
                          <li key={i.id} className="flex justify-between gap-4 py-2">
                            <span>{i.name}</span>
                            <span className="shrink-0 font-semibold">{i.amount}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                );
              })}
            </div>
          </More>
        )}
        {!canteen && (
          <More title="Change what I eat">
            <Choice<MenuChoice>
              label="Menu"
              value={profile.menu}
              options={[
                { id: 'mixed', label: 'Everything' },
                { id: 'no_fish', label: 'No fish' },
                { id: 'no_red', label: 'No red meat' }
              ]}
              onChange={(m) => patch({ menu: m })}
            />
          </More>
        )}
        <More title={session ? 'Change the workout' : 'Train anyway'}>
          <p className="mb-2 text-dim">Workout</p>
          <Choice<string> label="Workout" value={session ?? ''} options={WORKOUT_TEMPLATES.map((t) => ({ id: t.id, label: WORKOUT_SHORT[t.id] }))} onChange={(id) => setSession(id as SessionId)} />
          {!home && (
            <>
              <p className="mb-2 mt-4 text-dim">Gym</p>
              <Choice<'work' | 'home'>
                label="Gym"
                value={gym}
                options={[
                  { id: 'work', label: 'Gym at work' },
                  { id: 'home', label: 'At home' }
                ]}
                onChange={setGym}
              />
            </>
          )}
        </More>
        {day.kb != null && !kbDone && (
          <More title="Change the kettlebell session">
            <KbLibrary
              now={kb?.id}
              onPick={(x) => {
                setKbPick(x);
                setKbRunning(true);
              }}
            />
          </More>
        )}
        <More title="Supplements (optional)">
          <ul className="space-y-4">
            {SUPPLEMENTS.map((s) => (
              <li key={s.id}>
                <p className="font-semibold">
                  {s.name}, {s.dose}
                </p>
                <p className="text-sm text-dim">{s.when}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-dim">{SUPPLEMENT_SAFETY}</p>
        </More>
      </div>

      {making && <Recipe meal={making} onClose={() => setMaking(null)} />}
      {kbRunning && kb && (
        <KbRunner
          session={kb}
          early={day.week <= 4}
          done={kbDone}
          onDone={() => onLog(day.iso, KB_LOG, { done: true, sets: {} })}
          onClose={() => {
            setKbRunning(false);
            window.scrollTo(0, 0);
          }}
        />
      )}
      {running && session && (
        <Workout
          title={WORKOUT_SHORT[session]}
          moves={moves}
          log={log}
          history={(name) => lastSets(workouts, day.iso, name)}
          onLog={(next) => onLog(day.iso, session, next)}
          onClose={() => {
            setRunning(false);
            window.scrollTo(0, 0);
          }}
        />
      )}
    </div>
  );
}


/* ------------------------------------------------------------------ */
/* Canteen logger                                                      */
/* ------------------------------------------------------------------ */

function GalleyLogger({
  target, log, onChange
}: {
  target: Macros;
  log: Record<string, number>;
  onChange: (log: Record<string, number>) => void;
}) {
  const eaten = GALLEY_FOOD_DATABASE.reduce<Macros>(
    (sum, f) => {
      const n = log[f.id] ?? 0;
      return { kcal: sum.kcal + f.kcal * n, protein: sum.protein + f.protein * n, carbs: sum.carbs + f.carbs * n, fat: sum.fat + f.fat * n };
    },
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );
  const bars: [string, number, number, string][] = [
    ['Protein', eaten.protein, target.protein, 'bg-amber'],
    ['Carbs', eaten.carbs, target.carbs, 'bg-white'],
    ['Fat', eaten.fat, target.fat, 'bg-steel']
  ];
  const left = target.kcal - eaten.kcal;
  const setCount = (id: string, n: number) => {
    const next = { ...log };
    if (n > 0) next[id] = n;
    else delete next[id];
    onChange(next);
  };

  return (
    <Panel title="What did you eat?">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:order-2">
          <div className="rounded bg-carbon p-4 lg:sticky lg:top-20">
            <p className="display text-5xl" aria-live="polite">
              {num(Math.abs(left))} <span className="text-2xl text-dim">kcal {left >= 0 ? 'left' : 'over'}</span>
            </p>
            <div className="mt-4 space-y-3">
              {bars.map(([name, have, want, colour]) => (
                <div key={name}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{name}</span>
                    <span>{have <= want ? `${want - have} g left` : `${have - want} g over`}</span>
                  </div>
                  <div className="h-3 bg-rail">
                    <div className={`h-3 ${colour}`} style={{ width: `${Math.min(100, (have / want) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
            {eaten.kcal > 0 && (
              <div className="mt-4">
                <Button icon="trash" onClick={() => onChange({})}>
                  Clear today
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="lg:order-1 lg:col-span-2">
          <p className="mb-3 text-dim">Tap what the chef served. Each tap adds one portion.</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {GALLEY_FOOD_DATABASE.map((f) => {
              const n = log[f.id] ?? 0;
              return (
                <li key={f.id} className={`flex items-center gap-3 rounded border-2 p-2 ${n ? 'border-amber bg-carbon' : 'border-rail'}`}>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-semibold leading-tight">{f.name}</p>
                    <p className="mt-0.5 text-dim">{f.portionLabel}</p>
                    <p className="text-dim">
                      {f.kcal} kcal, {f.protein} g protein
                    </p>
                  </div>
                  <div className="flex flex-col items-center">
                    <button type="button" aria-label={`Add ${f.name}`} onClick={() => setCount(f.id, n + 1)} className="grid h-11 w-11 place-items-center rounded bg-amber text-carbon hover:bg-white">
                      <Icon name="plus" />
                    </button>
                    {n > 0 && (
                      <>
                        <span className="py-1 text-xl font-semibold">{n}</span>
                        <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setCount(f.id, n - 1)} className="grid h-11 w-11 place-items-center rounded border border-rail hover:border-white">
                          <Icon name="minus" />
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <p className="mt-5 max-w-prose text-dim">
        Canteen food often hides extra oil, so ask for sauce on the side. Packing whey helps you reach your protein; check your site rules on powders first.
      </p>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* 70 days                                                             */
/* ------------------------------------------------------------------ */

function PlanTab({
  profile, patch, schedule, today, done, onOpen, onBooklet, onKb
}: {
  profile: UserProfile;
  patch: Patch;
  schedule: DayPlan[];
  today: string;
  done: Set<string>;
  onOpen: (iso: string) => void;
  onBooklet: () => void;
  onKb: () => void;
}) {
  const [kb, setKb] = useState<KbSession | null>(null);
  const weeks = Array.from({ length: 10 }, (_, w) => schedule.slice(w * 7, w * 7 + 7));
  const sessions = schedule.filter((d) => d.session).length;
  const home = isHome(profile);
  const circuits = schedule.some((d) => d.kb != null);
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header>
        <h1 className="display text-4xl sm:text-5xl">Your 70 days</h1>
        <p className="mt-2 text-dim">
          {done.size} of {sessions} workouts done
        </p>
        <div className="mt-3 h-1.5 rounded-full bg-rail">
          <div className="h-1.5 rounded-full bg-amber" style={{ width: `${Math.min(100, (done.size / sessions) * 100)}%` }} />
        </div>
      </header>
      <div className="card p-4 sm:p-6">
        <p className="mb-4 text-dim">
          {home ? (
            <>
              <span className="font-semibold text-amber">Amber</span> days are workouts.{' '}
            </>
          ) : (
            <>
              <span className="font-semibold text-amber">Amber</span> days are at work, <span className="font-semibold text-steel">grey</span> days are at home.{' '}
            </>
          )}
          {circuits && 'KB marks a kettlebell session. '}Tap a day to open it.
        </p>
      <div className="grid grid-cols-7 gap-1 text-center text-sm text-dim sm:gap-2">
        {weeks[0].map((d) => (
          <span key={d.weekday}>{d.weekday.slice(0, 3)}</span>
        ))}
      </div>
      {weeks.map((week, w) => (
        <div key={w} className="mt-3">
          <p className="mb-1 text-sm">
            Week {w + 1} <span className="text-dim">from {formatDate(week[0].iso)}</span>
          </p>
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {week.map((d) => {
              const shift = d.type === 'shift' || (home && d.session !== null);
              const finished = done.has(d.iso);
              return (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => onOpen(d.iso)}
                  aria-label={`Day ${d.day}, ${d.weekday} ${formatDate(d.iso)}, ${home ? '' : `${PLACE[d.type]}, `}${d.session ? WORKOUT_NAME[d.session] : 'rest'}${finished ? ', done' : ''}`}
                  className={`relative flex min-h-[56px] flex-col items-start justify-between rounded-sm p-1.5 text-left leading-none hover:brightness-125 sm:p-2.5 ${
                    d.session ? `text-carbon ${shift ? 'bg-amber' : 'bg-steel'}` : shift ? 'bg-amber/20 text-amber' : 'bg-raised text-steel'
                  } ${d.iso === today ? 'outline outline-2 outline-offset-2 outline-white' : ''}`}
                >
                  <span className="text-xs">{d.day}</span>
                  <span className="text-xs font-semibold leading-none sm:text-base">{d.session ? WORKOUT_WORD[d.session] : 'Rest'}</span>
                  {d.kb != null && !finished && <span className="absolute right-0.5 top-0.5 rounded-sm bg-carbon px-0.5 text-[9px] font-bold leading-tight text-amber">KB</span>}
                  {finished && (
                    <span className="absolute right-0.5 top-0.5 grid h-5 w-5 place-items-center rounded bg-carbon text-white">
                      <Icon name="check" className="h-4 w-4" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      </div>
      <Button kind="main" icon="print" onClick={onBooklet}>
        See and print my logbook
      </Button>
      <More title="Kettlebell routines">
        <p className="mb-4 text-dim">Watch any routine from start to finish, or do it now.</p>
        <KbLibrary onPick={setKb} />
      </More>
      {kb && <KbRunner session={kb} early done={false} onDone={onKb} onClose={() => setKb(null)} />}
      <More title={home ? 'Change my training days' : 'Change my rota'}>
        {home ? <HomeWeekFields profile={profile} patch={patch} /> : <RotaFields profile={profile} patch={patch} />}
      </More>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

function ImportBackup({ restore }: { restore: (d: AppData) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<AppData | null>(null);
  const [message, setMessage] = useState('');

  const chooseFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setPending(parseBackup(await file.text()));
      setMessage('');
    } catch (err) {
      setPending(null);
      setMessage(err instanceof Error ? err.message : 'That file could not be read.');
    }
  };

  return (
    <div>
      <Button icon="upload" onClick={() => input.current?.click()}>
        Import a backup
      </Button>
      <input ref={input} type="file" accept=".json,application/json" className="hidden" onChange={chooseFile} aria-label="Choose a backup file" />
      {pending && (
        <div className="mt-4 rounded border border-amber p-4">
          <p>
            This backup has {Object.keys(pending.workouts).length} logged training days on a {planLabel(pending.profile)} plan. Importing it
            replaces everything on this device.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button
              kind="main"
              onClick={() => {
                restore(pending);
                setPending(null);
                setMessage('Backup imported.');
              }}
            >
              Replace my data
            </Button>
            <Button onClick={() => setPending(null)}>Cancel</Button>
          </div>
        </div>
      )}
      <p role="status" className="mt-3 text-amber">
        {message}
      </p>
    </div>
  );
}

function ExportBackup({ data }: { data: AppData }) {
  const [message, setMessage] = useState('');
  const exportFile = () => {
    const url = URL.createObjectURL(new Blob([makeBackup(data)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `away-gains-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    setMessage('Backup exported. Keep the file somewhere safe and private. It includes your progress photos.');
  };

  return (
    <div>
      <Button kind="main" icon="download" onClick={exportFile}>
        Export a backup
      </Button>
      <p role="status" className="mt-3 text-amber">
        {message}
      </p>
    </div>
  );
}

function KitPicker({ title, value, onChange }: { title: string; value: EquipmentItem[]; onChange: (v: EquipmentItem[]) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{title}</legend>
      <div className="grid grid-cols-2 gap-2">
        {EQUIPMENT_OPTIONS.map((e) => {
          const on = value.includes(e.id);
          return (
            <button
              key={e.id}
              type="button"
              aria-pressed={on}
              onClick={() => {
                const next = on ? value.filter((v) => v !== e.id) : [...value, e.id];
                onChange(next.length ? next : ['bands_bodyweight']);
              }}
              className={`flex min-h-[60px] items-center gap-3 rounded border-2 p-2 text-left text-sm font-semibold leading-tight ${
                on ? 'border-amber bg-carbon text-white' : 'border-rail bg-transparent text-dim hover:border-white'
              }`}
            >
              <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-sm border ${on ? 'border-amber bg-amber text-carbon' : 'border-dim'}`}>{on && <Icon name="check" className="h-4 w-4" />}</span>
              {e.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function SettingsTab({ profile, patch, data, restore, setPhotos, onBooklet }: { profile: UserProfile; patch: Patch; data: AppData; restore: (d: AppData) => void; setPhotos: (p: Photos) => void; onBooklet: () => void }) {
  // Changes are made to a draft first, then applied to the whole plan with one button.
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [message, setMessage] = useState('');
  useEffect(() => setDraft(profile), [profile]);
  const edit: Patch = (p) => {
    setMessage('');
    setDraft((prev) => sanitiseProfile({ ...prev, ...p }));
  };
  const changed = JSON.stringify(draft) !== JSON.stringify(profile);
  const home = isHome(draft);
  const before = calcTargets(profile);
  const targets = calcTargets(draft);
  const apply = () => {
    const notes: string[] = [];
    if (draft.planType !== profile.planType) notes.push(home ? 'switched to a plan for training at home' : 'switched to a plan built around your rota');
    if (home && JSON.stringify(draft.trainDays) !== JSON.stringify(profile.trainDays)) notes.push(`workouts moved to your ${draft.trainDays.length} training days`);
    if (home && (draft.wakeTime !== profile.wakeTime || draft.trainTime !== profile.trainTime)) notes.push('meal, workout and bed times moved');
    if (home && targets.home.kcal !== before.home.kcal) notes.push(`daily food ${num(before.home.kcal)} → ${num(targets.home.kcal)} kcal`);
    if (!home && targets.work.kcal !== before.work.kcal) notes.push(`work-day food ${num(before.work.kcal)} → ${num(targets.work.kcal)} kcal`);
    if (!home && targets.home.kcal !== before.home.kcal) notes.push(`home-day food ${num(before.home.kcal)} → ${num(targets.home.kcal)} kcal`);
    if (JSON.stringify(draft.workEquipment) !== JSON.stringify(profile.workEquipment) || JSON.stringify(draft.homeEquipment) !== JSON.stringify(profile.homeEquipment) || draft.jointFriendly !== profile.jointFriendly)
      notes.push('every workout now uses the equipment you picked');
    if (draft.kbCircuits !== profile.kbCircuits) notes.push(draft.kbCircuits ? 'kettlebell sessions added' : 'kettlebell sessions taken out');
    if (!home && (draft.rotation !== profile.rotation || draft.firstShift !== profile.firstShift)) notes.push('all 70 days rearranged around your rota');
    if (draft.startDate !== profile.startDate) notes.push(`day 1 is now ${formatDate(draft.startDate)}`);
    if (draft.shiftStart !== profile.shiftStart || draft.shiftHours !== profile.shiftHours) notes.push('meal, workout and bed times moved to fit your shift');
    if (draft.cateringMode !== profile.cateringMode) notes.push(draft.cateringMode === 'self_catered' ? 'shift meals are now recipes you cook' : 'shift meals now follow the canteen guide');
    patch(draft);
    setMessage(`Plan and logbook updated: ${notes.length ? notes.join('; ') : 'your changes are in'}.`);
    window.scrollTo(0, 0);
  };
  const KcalLine = ({ name, now, was, colour }: { name: string; now: Macros; was: Macros; colour: string }) => (
    <div>
      <dt className={`font-semibold ${colour}`}>{name}</dt>
      <dd className="display text-2xl sm:text-3xl">{num(now.kcal)} kcal</dd>
      <dd className="text-sm text-dim">{now.protein} g protein</dd>
      {changed && now.kcal !== was.kcal && <dd className="text-sm text-amber">Was {num(was.kcal)}</dd>}
    </div>
  );
  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-24">
      <h1 className="display text-4xl sm:text-5xl">Me</h1>
      {message && (
        <div role="status" className="rounded border border-amber bg-plate p-4">
          <p className="flex items-start gap-3">
            <Icon name="check" className="mt-0.5 h-5 w-5 shrink-0 text-amber" />
            {message}
          </p>
          <div className="mt-3">
            <Button kind="main" icon="booklet" onClick={onBooklet}>
              See my updated logbook
            </Button>
          </div>
        </div>
      )}
      <Panel>
        <dl className="grid grid-cols-2 gap-4">
          {home ? (
            <KcalLine name="Every day" now={targets.home} was={before.home} colour="text-amber" />
          ) : (
            <>
              <KcalLine name="Day at work" now={targets.work} was={before.work} colour="text-amber" />
              <KcalLine name="Day at home" now={targets.home} was={before.home} colour="text-steel" />
            </>
          )}
        </dl>
        {targets.floored && (
          <p className="mt-4 rounded border border-amber p-3 text-sm">
            We have used {num(targets.minKcal)} kcal as a safe minimum. Speak to a doctor or dietitian before eating less.
          </p>
        )}
        {targets.extraSteps > 0 && (
          <p className="mt-4 text-sm text-dim">
            Your shifts are light on steps. Add about {num(targets.extraSteps)} a day, around {Math.round(targets.extraSteps / 550) * 5} minutes of walking.
          </p>
        )}
      </Panel>
      <p className="text-sm text-dim">Change anything below, then tap Update my plan. Your workouts, food, times and printable logbook all change to match.</p>
      <More title="About you">
        <label className="mb-5 block max-w-sm text-dim">
          <span className="mb-1 block">Name, for your logbook cover (optional)</span>
          <input className="field" maxLength={40} autoComplete="name" value={draft.name} onChange={(e) => edit({ name: e.target.value })} />
        </label>
        <BodyFields profile={draft} patch={edit} />
      </More>
      <More title="Your photos">
        <PhotosPanel photos={data.photos} onChange={setPhotos} />
      </More>
      <More title={home ? 'Your training week' : 'Your rota'}>
        <div className="space-y-8">
          <PlanTypeField profile={draft} patch={edit} />
          {home ? <HomeWeekFields profile={draft} patch={edit} /> : <RotaFields profile={draft} patch={edit} />}
        </div>
      </More>
      {home && (
        <More title="Your gym and steps">
          <HomeGymFields profile={draft} patch={edit} />
        </More>
      )}
      {!home && <More title="Your shifts">
        <WorkFields profile={draft} patch={edit} />
        <div className="mt-5 grid grid-cols-2 gap-4">
          <label className="block text-dim">
            <span className="mb-1 block">Shift starts</span>
            <input
              type="time"
              className="field"
              value={draft.shiftStart}
              onChange={(e) => {
                if (e.target.value) edit({ shiftStart: e.target.value });
              }}
            />
          </label>
          <NumberField label="Shift hours" value={draft.shiftHours} limits={LIMITS.shiftHours} step={0.5} onChange={(shiftHours) => edit({ shiftHours })} />
        </div>
      </More>}
      <More title="Gym equipment">
        <button
          type="button"
          role="switch"
          aria-checked={draft.jointFriendly}
          onClick={() => edit({ jointFriendly: !draft.jointFriendly })}
          className={`mb-5 flex w-full items-center gap-4 rounded border-2 p-3 text-left ${draft.jointFriendly ? 'border-amber bg-carbon' : 'border-rail'}`}
        >
          <span className="flex-1 font-semibold">Go easy on my knees, elbows and back</span>
          <span className="font-semibold">{draft.jointFriendly ? 'On' : 'Off'}</span>
        </button>
        {(draft.homeEquipment.includes('kettlebells') || (!home && draft.workEquipment.includes('kettlebells'))) && (!home || homeCircuitDays(draft.trainDays).length > 0) && (
          <button
            type="button"
            role="switch"
            aria-checked={draft.kbCircuits}
            onClick={() => edit({ kbCircuits: !draft.kbCircuits })}
            className={`mb-5 flex w-full items-center gap-4 rounded border-2 p-3 text-left ${draft.kbCircuits ? 'border-amber bg-carbon' : 'border-rail'}`}
          >
            <span className="flex-1 font-semibold">Add 20 to 30-minute kettlebell sessions{home ? ' on days between workouts' : ', twice a week'}</span>
            <span className="font-semibold">{draft.kbCircuits ? 'On' : 'Off'}</span>
          </button>
        )}
        <div className="space-y-6">
          {!home && <KitPicker title="When you are away" value={draft.workEquipment} onChange={(workEquipment) => edit({ workEquipment })} />}
          <KitPicker title={home ? 'What you train with' : 'At home'} value={draft.homeEquipment} onChange={(homeEquipment) => edit({ homeEquipment })} />
        </div>
      </More>
      {changed && (
        <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-30 border-t border-amber bg-plate px-5 py-3 md:bottom-0">
          <div className="mx-auto flex max-w-2xl items-center gap-3">
            <p className="flex-1 text-sm">Changes not applied yet</p>
            <Button onClick={() => setDraft(profile)}>Undo</Button>
            <Button kind="main" icon="check" onClick={apply}>
              Update my plan
            </Button>
          </div>
        </div>
      )}
      <More title="Back up your data">
        <p className="mb-4 text-dim">Everything stays on this phone or computer. Export a backup now and then, in case you lose it or clear your browser.</p>
        <div className="flex flex-wrap gap-x-3">
          <ExportBackup data={data} />
          <ImportBackup restore={restore} />
        </div>
      </More>
      <p className="text-sm text-dim">{HEALTH_NOTE}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Printable logbook                                                   */
/* ------------------------------------------------------------------ */

const PX_PER_MM = 96 / 25.4;

function BookletTab({ book, setVolume, setDated, onBack }: { book: BookletProps; onBack: () => void; setVolume: (v: Volume) => void; setDated: (d: boolean) => void }) {
  const [mode, setMode] = useState<'read' | 'sheets'>('read');
  const [index, setIndex] = useState(0);
  const [width, setWidth] = useState(340);
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = frame.current;
    if (!el) return undefined;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const pages = pagesIn(book.schedule);
  const sides = sidesOf(book.schedule);
  const count = mode === 'read' ? pages : sides.length;
  const pageMm = mode === 'read' ? 148.5 : 297;
  const scale = Math.min(width, mode === 'read' ? 620 : 1100) / (pageMm * PX_PER_MM);
  const side = sides[Math.min(index, sides.length - 1)];
  const go = (i: number) => setIndex(Math.min(count - 1, Math.max(0, i)));

  const print = () => {
    const title = document.title;
    document.title = `Away Gains logbook volume ${book.volume}`;
    window.print();
    document.title = title;
  };

  return (
    <div>
      <Button icon="left" onClick={onBack}>
        Back to 70 days
      </Button>
      <div className="mt-4 grid gap-5 lg:grid-cols-3">
      <div className="min-w-0 space-y-5 lg:order-2">
        <Panel title="Print your logbook">
          <div className="space-y-4">
            <Choice<Volume>
              label="Volume"
              value={book.volume}
              options={[
                { id: 1, label: 'Weeks 1 to 5' },
                { id: 2, label: 'Weeks 6 to 10' }
              ]}
              onChange={setVolume}
            />
            <Choice<'dated' | 'blank'>
              label="Dates"
              value={book.dated ? 'dated' : 'blank'}
              options={[
                { id: 'dated', label: 'Print dates' },
                { id: 'blank', label: 'Leave dates blank' }
              ]}
              onChange={(v) => setDated(v === 'dated')}
            />
            <Button kind="main" icon="print" onClick={print}>
              Print volume {book.volume}
            </Button>
          </div>
        </Panel>
        <More title="Printer settings">
          <ul className="list-disc space-y-2 pl-5 text-dim">
            <li>A4 landscape, double-sided, flip on short edge</li>
            <li>Scale 100%, margins none, background graphics on</li>
            <li>{pages / 4} sheets: fold in half and staple on the fold</li>
          </ul>
          <p className="mt-4 text-sm text-dim">Print from Chrome or Edge on a computer. For a print shop, choose Save as PDF.</p>
        </More>
      </div>

      <div className="min-w-0 lg:order-1 lg:col-span-2">
        <Choice<'read' | 'sheets'>
          label="Preview"
          value={mode}
          options={[
            { id: 'read', label: 'Page by page' },
            { id: 'sheets', label: 'As printed sheets' }
          ]}
          onChange={(m) => {
            setMode(m);
            setIndex(0);
          }}
        />
        <div className="my-4 flex items-center gap-3">
          <Button icon="left" label="Previous" onClick={() => go(index - 1)} />
          <p className="flex-1 text-center text-sm">
            {mode === 'read'
              ? `Page ${index + 1} of ${pages}`
              : `Sheet ${side.sheet} of ${pages / 4}, ${side.side}: pages ${side.left} and ${side.right}`}
          </p>
          <Button icon="right" label="Next" onClick={() => go(index + 1)} />
        </div>
        <div ref={frame} className="overflow-hidden">
          <div style={{ height: 209.8 * PX_PER_MM * scale }}>
            <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: `${pageMm}mm` }}>
              {mode === 'read' ? <BookletPage n={index + 1} {...book} /> : <BookletSheet side={side} preview {...book} />}
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* App                                                                 */
/* ------------------------------------------------------------------ */

/** At home the day turns over in the small hours; on nights it follows the shift. */
const dayFor = (p: UserProfile): string => (isHome(p) ? currentDay('07:00', 10) : currentDay(p.shiftStart, p.shiftHours));

export default function App() {
  const [initial] = useState<AppData>(loadData);
  const [profile, setProfile] = useState<UserProfile>(initial.profile);
  const [workouts, setWorkouts] = useState<WorkoutLogs>(initial.workouts);
  const [galley, setGalley] = useState<GalleyLogs>(initial.galley);
  const [photos, setPhotos] = useState<Photos>(initial.photos);
  const [track, setTrack] = useState<Track>(initial.track);
  const [saveFailed, setSaveFailed] = useState(false);

  const [started, setStarted] = useState(false);
  // The front page shows every time the app is opened.
  const [home, setHome] = useState(true);
  const [tab, setTab] = useState<Tab>('today');
  const [volume, setVolume] = useState<Volume>(1);
  const [dated, setDated] = useState(true);

  const [today, setToday] = useState(() => dayFor(initial.profile));
  const [pickedDay, setPickedDay] = useState<string | null>(null);

  useEffect(() => {
    if (!saveData('profile', profile)) setSaveFailed(true);
  }, [profile]);
  useEffect(() => {
    if (!saveData('workouts', workouts)) setSaveFailed(true);
  }, [workouts]);
  useEffect(() => {
    if (!saveData('galley', galley)) setSaveFailed(true);
  }, [galley]);

  useEffect(() => {
    if (!saveData('photos', photos)) setSaveFailed(true);
  }, [photos]);

  useEffect(() => {
    if (!saveData('track', track)) setSaveFailed(true);
  }, [track]);

  // Move on to the next day if the app is left open or brought back from the background.
  useEffect(() => {
    const refresh = () => setToday(dayFor(profile));
    refresh();
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [profile.planType, profile.shiftStart, profile.shiftHours]); // eslint-disable-line react-hooks/exhaustive-deps

  // Phones keep an installed app in memory, so coming back after a while counts as opening it again.
  // Never while a workout, timer or recipe is on screen.
  useEffect(() => {
    let left = 0;
    const back = () => {
      if (document.visibilityState === 'hidden') left = Date.now();
      else if (left && Date.now() - left > 15 * 60000 && !document.querySelector('[role="dialog"]')) {
        setHome(true);
        setStarted(false);
        setTab('today');
        setPickedDay(null);
        window.scrollTo(0, 0);
      }
    };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, []);

  const targets = useMemo(() => calcTargets(profile), [profile]);
  const schedule = useMemo(() => buildSchedule(profile), [profile]);
  const openDay = schedule.find((d) => d.iso === (pickedDay ?? today)) ?? schedule[0];
  const finished = today > schedule[69].iso;

  const done = useMemo(() => {
    const inPlan = new Set(schedule.map((d) => d.iso));
    return new Set(Object.keys(workouts).filter((iso) => inPlan.has(iso) && Object.entries(workouts[iso]).some(([k, l]) => k !== KB_LOG && l?.done)));
  }, [workouts, schedule]);

  const patch = (p: Partial<UserProfile>) => setProfile((prev) => sanitiseProfile({ ...prev, ...p }));
  const restore = (d: AppData) => {
    setProfile({ ...d.profile, ready: true });
    setWorkouts(d.workouts);
    setGalley(d.galley);
    setPhotos(d.photos);
    setTrack(d.track);
    setPickedDay(null);
    setHome(false);
  };
  const show = (next: Tab) => {
    setTab(next);
    if (next !== 'today') setPickedDay(null);
    window.scrollTo(0, 0);
  };

  const book: BookletProps = { profile, targets, schedule, volume, dated, personal: true };

  if (!profile.ready || home) {
    return started && !profile.ready ? (
      <div className="min-h-screen bg-carbon text-white">
        <FirstRun profile={profile} patch={patch} onExit={() => setStarted(false)} />
      </div>
    ) : (
      <Welcome
        profile={profile}
        onStart={() => {
          setHome(false);
          setStarted(true);
          window.scrollTo(0, 0);
        }}
        importer={<ImportBackup restore={restore} />}
      />
    );
  }

  return (
    <>
      <div className="screen-only min-h-screen bg-carbon pb-24 text-white md:pb-12">
        <header className="sticky top-0 z-20 border-b border-white/10 bg-carbon">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
            <button
              type="button"
              aria-label="Away Gains front page"
              onClick={() => {
                setHome(true);
                window.scrollTo(0, 0);
              }}
              className="flex min-h-[44px] items-center gap-3"
            >
              <LogoMark className="h-8" />
              <Wordmark className="h-[14px]" />
            </button>
            <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-white/10 bg-carbon pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:pb-0">
              {TABS.map((t) => {
                const active = tab === t.id || (tab === 'booklet' && t.id === 'plan');
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      setPickedDay(null);
                      show(t.id);
                    }}
                    className={`flex min-h-[60px] flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold md:min-h-[44px] md:flex-none md:flex-row md:gap-2 md:rounded md:px-5 md:text-sm ${
                      active ? 'text-amber md:bg-amber md:text-carbon' : 'text-dim hover:text-white'
                    }`}
                  >
                    <Icon name={t.icon} />
                    {t.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-5 pt-6 sm:px-8">
          {saveFailed && (
            <p role="alert" className="mb-4 rounded border border-amber p-3">
              This browser is not saving your data. Turn off private browsing, or export a backup in Settings before you close the app.
            </p>
          )}
          {tab === 'today' && finished && !pickedDay && (
            <div className="mx-auto mb-4 max-w-2xl rounded border border-amber p-4">
              <p className="mb-3 text-lg font-semibold">You have finished your 70 days: {done.size} workouts done.</p>
              <Button kind="main" onClick={() => {
                patch({ startDate: today });
                setPhotos(nextBlockPhotos(photos));
              }}>
                Start another 70 days
              </Button>
            </div>
          )}
          {tab === 'today' && today < schedule[0].iso && !pickedDay && (
            <p className="mx-auto mb-4 max-w-2xl text-amber">Your plan starts on {schedule[0].weekday} {formatDate(schedule[0].iso)}. This is day 1.</p>
          )}

          {tab === 'today' && !pickedDay && (
            <PhotoPrompt
              photos={photos}
              onChange={setPhotos}
              when={today >= schedule[69].iso ? 'finish' : today <= schedule[6].iso ? 'start' : null}
            />
          )}
          {tab === 'today' && (
            <TodayTab
              key={`${openDay.iso}-${openDay.session}-${openDay.gym}`}
              profile={profile}
              patch={patch}
              day={openDay}
              schedule={schedule}
              today={today}
              targets={targets}
              workouts={workouts}
              galleyLog={galley[openDay.iso] ?? {}}
              onGalley={(log) => setGalley((prev) => ({ ...prev, [openDay.iso]: log }))}
              onToday={() => setPickedDay(null)}
              picked={pickedDay !== null && pickedDay !== today}
              onLog={(iso, session, log) => setWorkouts((prev) => ({ ...prev, [iso]: { ...prev[iso], [session]: log } }))}
            />
          )}
          {tab === 'plan' && (
            <PlanTab
              profile={profile}
              patch={patch}
              schedule={schedule}
              today={today}
              done={done}
              onBooklet={() => show('booklet')}
              onKb={() => setWorkouts((prev) => ({ ...prev, [today]: { ...prev[today], [KB_LOG]: { done: true, sets: {} } } }))}
              onOpen={(iso) => {
                show('today');
                setPickedDay(iso);
              }}
            />
          )}
          {tab === 'settings' && <SettingsTab profile={profile} patch={patch} data={{ profile, workouts, galley, photos, track }} restore={restore} setPhotos={setPhotos} onBooklet={() => show('booklet')} />}
          {tab === 'booklet' && <BookletTab book={book} setVolume={setVolume} setDated={setDated} onBack={() => show('plan')} />}
        </main>
      </div>

      {tab === 'booklet' && <PrintableBooklet {...book} />}
    </>
  );
}
