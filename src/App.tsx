import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import backPhoto from './assets/back.jpg';
import chickenPhoto from './assets/chicken.jpg';
import handPhoto from './assets/hand.jpg';
import heroWide from './assets/hero-wide.jpg';
import prepPhoto from './assets/prep.jpg';
import workerPhoto from './assets/worker.jpg';
import { GALLEY_FOOD_DATABASE, WORKOUT_TEMPLATES } from './data/equipmentMap';
import type { EquipmentItem, SessionId } from './data/equipmentMap';
import { HEALTH_NOTE, SUPPLEMENTS, SUPPLEMENT_SAFETY } from './data/menus';
import { FormFigure, Icon } from './components/Art';
import type { IconName } from './components/Art';
import { BookletPage, BookletSheet, PAGES_PER_VOLUME, PrintableBooklet, SIDES } from './components/Booklet';
import type { BookletProps, Volume } from './components/Booklet';
import { LogoMark, Wordmark } from './components/Logo';
import { Figures } from './components/Figures';
import { Welcome } from './components/Welcome';
import {
  EQUIPMENT_OPTIONS, LIMITS, ROTATIONS, ROTATION_KEYS, SESSION_CODE, SESSION_SHORT, addDays, buildSchedule, calcTargets,
  cleanNumber, currentDay, dayTimes, emptySets, formatDate, isIsoDate, lastSets, loadData, makeBackup, menuForWeek, mondayOf,
  movementsFor, parseBackup, portionText, sanitiseProfile, saveData, scaleMenu, shoppingList, thisMonday
} from './lib/engine';
import type {
  AppData, DayPlan, GalleyLogs, Macros, MenuChoice, Movement, ScaledMenu, SessionLog, SetEntry, Targets, UserProfile,
  WorkoutLogs
} from './lib/engine';

type Tab = 'today' | 'food' | 'plan' | 'settings' | 'booklet';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'today', label: 'Today', icon: 'train' },
  { id: 'food', label: 'Food', icon: 'food' },
  { id: 'plan', label: '70 days', icon: 'calendar' },
  { id: 'settings', label: 'Settings', icon: 'setup' }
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

/** Full-width photo at the top of a screen, with the title set over its lower edge. */
function PhotoHead({ photo, at, title, children }: { photo: string; at: string; title: string; children?: ReactNode }) {
  return (
    <section className="relative isolate -mx-5 -mt-6 flex min-h-[270px] flex-col justify-end overflow-hidden px-5 pb-6 sm:mx-0 sm:mt-0 sm:min-h-[340px] sm:px-8 sm:pb-8">
      <img src={photo} alt="" className={`absolute inset-0 -z-10 h-full w-full object-cover ${at}`} />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-carbon via-carbon/45 to-transparent" />
      <h1 className="display text-5xl sm:text-7xl">{title}</h1>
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
  { id: 4000, label: 'Mostly sitting' },
  { id: 8000, label: 'A bit of both' },
  { id: 12000, label: 'On my feet' },
  { id: 16000, label: 'Always moving' }
];

const GYMS: { id: string; label: string; kit: EquipmentItem[] }[] = [
  { id: 'full', label: 'Full gym', kit: ['barbell_rack', 'dumbbells', 'cables', 'leg_machines', 'upper_machines', 'pullup_dip', 'bands_bodyweight'] },
  { id: 'basic', label: 'Dumbbells and bench', kit: ['dumbbells', 'bands_bodyweight'] },
  { id: 'none', label: 'Bands or bodyweight', kit: ['bands_bodyweight'] }
];
const gymId = (kit: EquipmentItem[]): string =>
  GYMS.find((g) => g.kit.length === kit.length && g.kit.every((k) => kit.includes(k)))?.id ?? '';

function RotaFields({ profile, patch }: { profile: UserProfile; patch: Patch }) {
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-dim">Days on / days off</p>
        <Choice label="Rotation" value={profile.rotation} options={ROTATION_KEYS.map((r) => ({ id: r, label: r }))} onChange={(rotation) => patch({ rotation })} />
      </div>
      <label className="block max-w-sm text-dim">
        <span className="mb-1 block">First day of your current or next shift block</span>
        <input
          type="date"
          className="field"
          value={profile.firstShift}
          onChange={(e) => {
            if (isIsoDate(e.target.value)) patch({ firstShift: e.target.value });
          }}
        />
      </label>
      <div>
        <p className="mb-2 text-dim">Start the 70 days</p>
        <Choice<string>
          label="Start week"
          value={profile.startDate}
          options={[
            ...(profile.startDate !== thisMonday() && profile.startDate !== addDays(thisMonday(), 7)
              ? [{ id: profile.startDate, label: `Monday ${formatDate(profile.startDate)}` }]
              : []),
            { id: thisMonday(), label: 'This week' },
            { id: addDays(thisMonday(), 7), label: `Next Monday, ${formatDate(addDays(thisMonday(), 7))}` }
          ]}
          onChange={(startDate) => patch({ startDate })}
        />
      </div>
      {ROTATIONS[profile.rotation].off >= 7 && (
        <label className="flex min-h-[44px] items-center gap-3">
          <input type="checkbox" className="h-6 w-6 accent-amber" checked={profile.leaveTraining} onChange={(e) => patch({ leaveTraining: e.target.checked })} />
          Plan some home workouts while I am on leave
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
        <p className="mb-2 text-dim">How active is your shift?</p>
        <Choice<number> label="Activity on shift" value={profile.workSteps} options={STEP_LEVELS} onChange={(workSteps) => patch({ workSteps })} />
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
  const titles = ['When do you work?', 'About you', 'Your shifts'];
  const go = (n: number) => {
    setStep(n);
    window.scrollTo(0, 0);
  };
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-2">
      <div className="relative isolate h-44 overflow-hidden lg:sticky lg:top-0 lg:h-screen">
        <img src={[workerPhoto, backPhoto, prepPhoto][step]} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_22%] lg:object-[50%_45%]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-carbon/80 via-carbon/10 to-carbon lg:to-transparent" />
        <div className="flex items-center gap-3 p-5 lg:p-10">
          <LogoMark className="h-9" />
          <Wordmark className="h-[15px]" />
        </div>
      </div>
      <main className="mx-auto w-full max-w-xl px-5 pb-12 pt-8 lg:flex lg:flex-col lg:justify-center lg:px-10">
        <div className="mb-3 flex gap-2" aria-hidden="true">
          {titles.map((t, i) => (
            <span key={t} className={`h-1 flex-1 ${i <= step ? 'bg-amber' : 'bg-rail'}`} />
          ))}
        </div>
        <p className="mb-6 text-sm text-dim">Question {step + 1} of 3</p>
        <h1 className="display mb-7 text-4xl lg:text-5xl">{titles[step]}</h1>
        {step === 0 && <RotaFields profile={profile} patch={patch} />}
        {step === 1 && <BodyFields profile={profile} patch={patch} />}
        {step === 2 && <WorkFields profile={profile} patch={patch} />}
        <div className="mt-10 flex gap-3">
          <Button onClick={() => (step > 0 ? go(step - 1) : onExit())}>Back</Button>
          {step < 2 ? (
            <Button kind="main" onClick={() => go(step + 1)}>
              Next
            </Button>
          ) : (
            <Button kind="main" icon="check" onClick={() => patch({ ready: true })}>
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

/** The week you are looking at. Tap a day, or move a week at a time. */
function WeekStrip({ schedule, day, workouts, onDay }: { schedule: DayPlan[]; day: DayPlan; workouts: WorkoutLogs; onDay: (iso: string) => void }) {
  const week = schedule.filter((d) => d.week === day.week);
  const jump = (n: number) => {
    const next = schedule[day.day - 1 + n];
    if (next) onDay(next.iso);
  };
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" aria-label="Previous week" disabled={day.week === 1} onClick={() => jump(-7)} className="grid h-11 w-11 place-items-center rounded hover:bg-plate disabled:opacity-25">
          <Icon name="left" />
        </button>
        <p>
          <span className="font-semibold">Week {day.week}</span> <span className="text-dim">day {day.day} of 70</span>
        </p>
        <button type="button" aria-label="Next week" disabled={day.week === 10} onClick={() => jump(7)} className="grid h-11 w-11 place-items-center rounded hover:bg-plate disabled:opacity-25">
          <Icon name="right" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {week.map((d) => {
          const picked = d.iso === day.iso;
          const done = Object.values(workouts[d.iso] ?? {}).some((l) => l?.done);
          return (
            <button
              key={d.iso}
              type="button"
              aria-pressed={picked}
              aria-label={`${d.weekday} ${formatDate(d.iso)}, ${d.session ? SESSION_SHORT[d.session] : 'rest'}${done ? ', done' : ''}`}
              onClick={() => onDay(d.iso)}
              className={`flex min-h-[70px] flex-col items-center justify-center gap-1.5 border-b-2 ${picked ? 'border-amber text-white' : 'border-rail text-dim hover:text-white'}`}
            >
              <span className="text-sm">{d.weekday.slice(0, 3)}</span>
              <span className="text-xl font-semibold leading-none">{Number(d.iso.slice(8))}</span>
              <span className={`h-1 w-4 ${done ? 'bg-white' : d.session ? (d.type === 'shift' ? 'bg-amber' : 'bg-steel') : 'bg-transparent'}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

const isLogged = (s: SetEntry): boolean => s.reps !== '';

function ExerciseRow({
  move, sets, last, open, onToggle, onSet, onNext
}: {
  move: Movement;
  sets: SetEntry[];
  last: ReturnType<typeof lastSets>;
  open: boolean;
  onToggle: () => void;
  onSet: (index: number, entry: SetEntry) => void;
  onNext: (() => void) | null;
}) {
  const [extra, setExtra] = useState(false);
  const shown = extra || sets.slice(move.sets).some(isLogged) ? 4 : move.sets;
  const count = sets.filter(isLogged).length;
  const complete = count >= move.sets;
  return (
    <li className={`card overflow-hidden ${open ? 'is-open' : ''}`}>
      <button type="button" aria-expanded={open} onClick={onToggle} className="flex min-h-[76px] w-full items-center gap-4 px-5 py-4 text-left">
        <span className="min-w-0 flex-1">
          <span className={`block font-semibold leading-tight ${open ? 'text-2xl' : 'text-lg'}`}>{move.name}</span>
          <span className={`mt-1 block text-dim`}>
            {move.setsReps}, rest {move.rest}
          </span>
        </span>
        {complete ? (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber text-carbon">
            <Icon name="check" />
            <span className="sr-only">All sets logged</span>
          </span>
        ) : (
          <span className="shrink-0 text-sm text-dim">
            {count} of {move.sets}
          </span>
        )}
      </button>
      {open && (
        <div className="px-5 pb-5">
          <div className="bg-carbon pb-4">
            <FormFigure movement={move.name} className="mx-auto w-full max-w-md" />
            <div className="mt-2 px-4 text-dim">
              {move.detail && <p className="mb-1 font-semibold text-white">{move.detail}</p>}
              <p>{move.cue || 'Lower the weight slowly, for 2 to 3 seconds.'}</p>
            </div>
          </div>
          {last && (
            <p className="mt-3 rounded bg-raised p-3 text-sm">
              Last time: {last.sets.map((s) => (s.kg ? `${s.kg} kg × ${s.reps}` : `${s.reps} reps`)).join(', ')}
            </p>
          )}
          <div className="mt-4 space-y-2">
            {sets.slice(0, shown).map((s, i) => (
              <div key={i} role="group" aria-label={`${move.name}, set ${i + 1}`} className="flex items-center gap-3">
                <span className="w-12 shrink-0 font-semibold">Set {i + 1}</span>
                <input
                  className="field set-input"
                  inputMode="decimal"
                  placeholder="kg"
                  aria-label={`Set ${i + 1} weight in kg`}
                  value={s.kg}
                  onChange={(e) => onSet(i, { ...s, kg: cleanNumber(e.target.value, true) })}
                />
                <span aria-hidden="true">×</span>
                <input
                  className="field set-input"
                  inputMode="numeric"
                  placeholder="reps"
                  aria-label={`Set ${i + 1} reps`}
                  value={s.reps}
                  onChange={(e) => onSet(i, { ...s, reps: cleanNumber(e.target.value, false) })}
                />
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            {onNext && (
              <Button kind={complete ? 'main' : 'plain'} onClick={onNext}>
                Next exercise
              </Button>
            )}
            {shown < 4 && (
              <Button icon="plus" onClick={() => setExtra(true)}>
                Add a set
              </Button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

function TodayTab({
  profile, day, schedule, today, targets, workouts, onLog, onDay, onFood
}: {
  profile: UserProfile;
  day: DayPlan;
  schedule: DayPlan[];
  today: string;
  targets: Targets;
  workouts: WorkoutLogs;
  onLog: (iso: string, session: SessionId, log: SessionLog) => void;
  onDay: (iso: string) => void;
  onFood: () => void;
}) {
  const [session, setSession] = useState<SessionId | null>(day.session);
  const [gym, setGym] = useState<'work' | 'home'>(day.gym);
  const [openMove, setOpenMove] = useState<number | null>(0);

  const log: SessionLog = (session && workouts[day.iso]?.[session]) || { done: false, sets: {} };
  const moves = session ? movementsFor(session, gym === 'work' ? profile.workEquipment : profile.homeEquipment, profile.jointFriendly) : [];
  const target = day.type === 'leave' ? targets.home : targets.work;
  const express = day.express && session === day.session;
  const setsPlanned = moves.reduce((n, m) => n + m.sets, 0);
  const setsLogged = moves.reduce((n, m) => n + Math.min(m.sets, (log.sets[m.name] ?? []).filter(isLogged).length), 0);

  return (
    <div className="space-y-5">
      <PhotoHead
        photo={!session ? (day.type === 'leave' ? prepPhoto : heroWide) : session.startsWith('upper') ? backPhoto : handPhoto}
        at={!session ? 'object-[70%_50%]' : session.startsWith('upper') ? 'object-[50%_72%]' : 'object-[50%_80%]'}
        title={session ? SESSION_SHORT[session] : 'Rest day'}
      >
        <p className="mt-3 text-lg">
          {day.iso === today ? 'Today' : `${day.weekday} ${formatDate(day.iso)}`}, {day.type === 'shift' ? 'on shift' : 'on leave'}.{' '}
          {!session
            ? 'No lifting. Ten minutes of stretching is plenty.'
            : express
              ? `Last shift before leave: train before work, about ${dayTimes(profile, day).gym}, with 45-second rests.`
              : `${moves.length} exercises, 45 to 60 minutes.`}
        </p>
        {session && (
          <div className="mt-5 flex items-center gap-4">
            <div className="h-1 flex-1 bg-white/25">
              <div className="h-1 bg-amber" style={{ width: `${log.done ? 100 : (setsLogged / setsPlanned) * 100}%` }} />
            </div>
            <span className="text-sm">{log.done ? 'Done' : `${setsLogged} of ${setsPlanned} sets`}</span>
          </div>
        )}
      </PhotoHead>
      <WeekStrip schedule={schedule} day={day} workouts={workouts} onDay={onDay} />

      <div className="grid items-start gap-5 lg:grid-cols-3">
        {session && (
          <div className="space-y-3 lg:col-span-2">
            <ul className="space-y-1">
              {moves.map((m, i) => {
                const sets = log.sets[m.name] ?? emptySets();
                return (
                  <ExerciseRow
                    key={m.name}
                    move={m}
                    sets={sets}
                    last={lastSets(workouts, day.iso, m.name)}
                    open={openMove === i}
                    onToggle={() => setOpenMove(openMove === i ? null : i)}
                    onNext={i < moves.length - 1 ? () => setOpenMove(i + 1) : null}
                    onSet={(j, entry) => onLog(day.iso, session, { ...log, sets: { ...log.sets, [m.name]: sets.map((s, k) => (k === j ? entry : s)) } })}
                  />
                );
              })}
            </ul>
            {log.done ? (
              <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
                <p className="flex items-center gap-3 text-lg font-semibold">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-amber text-carbon">
                    <Icon name="check" />
                  </span>
                  Workout done
                </p>
                <Button onClick={() => onLog(day.iso, session, { ...log, done: false })}>Undo</Button>
              </div>
            ) : (
              <button type="button" onClick={() => onLog(day.iso, session, { ...log, done: true })} className="min-h-[60px] w-full rounded bg-amber text-lg font-bold text-carbon hover:bg-white">
                Finish workout
              </button>
            )}
            <p className="text-sm text-dim">Sets save as you type. Once every set hits the top number of reps, add 2.5 to 5 kg next time.</p>
          </div>
        )}
        <div className={`space-y-5 ${session ? '' : 'lg:col-span-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5 lg:space-y-0'}`}>
          <button type="button" onClick={onFood} className="card block w-full p-5 text-left hover:bg-raised">
            <span className="mb-4 flex items-center justify-between">
              <span className="text-lg font-semibold">Food for the day</span>
              <Icon name="right" />
            </span>
            <Figures macros={target} small />
          </button>
          <More title={session ? 'Change this workout' : 'Train anyway'}>
            <p className="mb-2 text-dim">Workout</p>
            <Choice<string>
              label="Workout"
              value={session ?? ''}
              options={WORKOUT_TEMPLATES.map((t) => ({ id: t.id, label: SESSION_SHORT[t.id] }))}
              onChange={(id) => setSession(id as SessionId)}
            />
            <p className="mb-2 mt-4 text-dim">Gym</p>
            <Choice<'work' | 'home'>
              label="Gym"
              value={gym}
              options={[
                { id: 'work', label: 'Gym away' },
                { id: 'home', label: 'Gym at home' }
              ]}
              onChange={setGym}
            />
          </More>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Food                                                                */
/* ------------------------------------------------------------------ */

function MenuCard({ menu, times }: { menu: ScaledMenu; times: ReturnType<typeof dayTimes> }) {
  return (
    <div>
      <ul className="divide-y divide-white/10">
        {menu.meals.map((meal) => (
          <li key={meal.slot} className="flex gap-4 py-4">
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline justify-between gap-3">
                <span className="text-xl font-semibold">{meal.slot}</span>
                <span className="text-dim">{times[meal.slot]}</span>
              </p>
              <p className="text-dim">{meal.items.map((i) => portionText(i.food, i.amount)).join(', ')}</p>
              <p className="mt-1 text-sm">
                {Math.round(meal.macros.kcal)} kcal, {Math.round(meal.macros.protein)} g protein
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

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

function FoodTab({
  profile, patch, targets, schedule, day, log, onLog
}: {
  profile: UserProfile;
  patch: Patch;
  targets: Targets;
  schedule: DayPlan[];
  /** Today, or the first day of a plan that has not started. */
  day: DayPlan;
  log: Record<string, number>;
  onLog: (log: Record<string, number>) => void;
}) {
  const [kind, setKind] = useState<'shift' | 'leave'>(day.type);
  const target = kind === 'shift' ? targets.work : targets.home;
  const canteen = kind === 'shift' && profile.cateringMode === 'employer_catered';
  const menu = kind === 'shift' ? scaleMenu(menuForWeek(profile.menu, day.week), target) : scaleMenu('leave', target);
  const list = shoppingList(profile, targets, schedule.filter((d) => d.week === day.week));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PhotoHead
        photo={kind === 'shift' && profile.cateringMode === 'self_catered' ? chickenPhoto : prepPhoto}
        at={kind === 'shift' && profile.cateringMode === 'self_catered' ? 'object-[48%_60%]' : 'object-[50%_45%]'}
        title="Food"
      />
      <Choice<'shift' | 'leave'>
        label="Type of day"
        value={kind}
        options={[
          { id: 'shift', label: 'Shift day' },
          { id: 'leave', label: 'Leave day' }
        ]}
        onChange={setKind}
      />
      {canteen ? (
        <GalleyLogger target={target} log={log} onChange={onLog} />
      ) : (
        <>
          <section className="py-3">
            <Figures macros={target} />
          </section>
          <Panel title={menu.name}>
            <MenuCard menu={menu} times={dayTimes(profile, { type: kind, express: false })} />
          </Panel>
          {kind === 'shift' && (
            <More title="Swap the menu">
              <Choice<MenuChoice>
                label="Menu"
                value={profile.menu}
                options={[
                  { id: 'rotate', label: 'New menu each week' },
                  { id: 'A', label: 'Chicken and rice' },
                  { id: 'B', label: 'Beef chilli' },
                  { id: 'C', label: 'Turkey and salmon' }
                ]}
                onChange={(m) => patch({ menu: m })}
              />
            </More>
          )}
        </>
      )}
      {list.length > 0 && (
        <More title="Shopping list for this week">
          <ul className="divide-y divide-rail">
            {list.map((i) => (
              <li key={i.food} className="flex justify-between gap-4 py-2">
                <span>{i.name}</span>
                <span className="shrink-0 font-semibold">{i.amount}</span>
              </li>
            ))}
          </ul>
        </More>
      )}
      <More title="Supplements (optional)">
        <ul className="space-y-4">
          {SUPPLEMENTS.map((s) => (
            <li key={s.id} className="flex gap-4">
              <div>
                <p className="font-semibold">
                  {s.name}, {s.dose}
                </p>
                <p className="text-sm text-dim">{s.when}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-dim">{SUPPLEMENT_SAFETY}</p>
      </More>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 70 days                                                             */
/* ------------------------------------------------------------------ */

function PlanTab({
  profile, patch, schedule, today, done, onOpen, onBooklet
}: {
  profile: UserProfile;
  patch: Patch;
  schedule: DayPlan[];
  today: string;
  done: Set<string>;
  onOpen: (iso: string) => void;
  onBooklet: () => void;
}) {
  const weeks = Array.from({ length: 10 }, (_, w) => schedule.slice(w * 7, w * 7 + 7));
  const sessions = schedule.filter((d) => d.session).length;
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PhotoHead photo={workerPhoto} at="object-[50%_32%]" title="70 days">
        <p className="mt-3 text-lg">
          {done.size} of {sessions} workouts done
        </p>
        <div className="mt-5 h-1 bg-white/25">
          <div className="h-1 bg-amber" style={{ width: `${Math.min(100, (done.size / sessions) * 100)}%` }} />
        </div>
      </PhotoHead>
      <div className="card p-4 sm:p-6">
        <p className="mb-4 text-dim">
          <span className="font-semibold text-amber">Amber</span> is shift, <span className="font-semibold text-steel">grey</span> is leave. Filled days are workouts. Tap one to open it.
        </p>
      <div className="grid grid-cols-7 gap-1 text-center text-sm text-dim sm:gap-2">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      {weeks.map((week, w) => (
        <div key={w} className="mt-3">
          <p className="mb-1 text-sm">
            Week {w + 1} <span className="text-dim">from {formatDate(week[0].iso)}</span>
          </p>
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {week.map((d) => {
              const shift = d.type === 'shift';
              const finished = done.has(d.iso);
              return (
                <button
                  key={d.iso}
                  type="button"
                  onClick={() => onOpen(d.iso)}
                  aria-label={`Day ${d.day}, ${d.weekday} ${formatDate(d.iso)}, ${d.type}, ${d.session ? SESSION_SHORT[d.session] : 'rest'}${finished ? ', done' : ''}`}
                  className={`relative flex min-h-[56px] flex-col items-start justify-between rounded-sm p-1.5 text-left leading-none hover:brightness-125 sm:p-2.5 ${
                    d.session ? `text-carbon ${shift ? 'bg-amber' : 'bg-steel'}` : shift ? 'bg-amber/20 text-amber' : 'bg-raised text-steel'
                  } ${d.iso === today ? 'outline outline-2 outline-offset-2 outline-white' : ''}`}
                >
                  <span className="text-xs">{d.day}</span>
                  <span className={`font-semibold leading-none ${d.session ? 'text-lg' : 'text-sm sm:text-lg'}`}>{d.session ? SESSION_CODE[d.session] : 'Rest'}</span>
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
        <p className="mt-4 text-sm text-dim">L is lower body, U is upper body.</p>
      </div>
      <Button kind="main" icon="print" onClick={onBooklet}>
        Print as a pocket logbook
      </Button>
      <More title="Change my rota">
        <RotaFields profile={profile} patch={patch} />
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
            This backup has {Object.keys(pending.workouts).length} logged training days and a {pending.profile.rotation} rotation. Importing it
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
    setMessage('Backup exported. Keep the file somewhere safe, such as your cloud drive.');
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

function SettingsTab({ profile, patch, targets, data, restore }: { profile: UserProfile; patch: Patch; targets: Targets; data: AppData; restore: (d: AppData) => void }) {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="display text-5xl sm:text-7xl">Settings</h1>
      <Panel>
        <dl className="grid grid-cols-2 gap-4">
          {(
            [
              ['Shift day', targets.work, 'text-amber'],
              ['Leave day', targets.home, 'text-steel']
            ] as [string, Macros, string][]
          ).map(([name, m, colour]) => (
            <div key={name}>
              <dt className={`font-semibold ${colour}`}>{name}</dt>
              <dd className="display text-2xl sm:text-3xl">{num(m.kcal)} kcal</dd>
              <dd className="text-sm text-dim">{m.protein} g protein</dd>
            </div>
          ))}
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
      <More title="About you">
        <BodyFields profile={profile} patch={patch} />
      </More>
      <More title="Your shifts">
        <WorkFields profile={profile} patch={patch} />
        <div className="mt-5 grid grid-cols-2 gap-4">
          <label className="block text-dim">
            <span className="mb-1 block">Shift starts</span>
            <input
              type="time"
              className="field"
              value={profile.shiftStart}
              onChange={(e) => {
                if (e.target.value) patch({ shiftStart: e.target.value });
              }}
            />
          </label>
          <NumberField label="Shift hours" value={profile.shiftHours} limits={LIMITS.shiftHours} step={0.5} onChange={(shiftHours) => patch({ shiftHours })} />
          <NumberField label="Steps on shift" value={profile.workSteps} limits={LIMITS.workSteps} onChange={(workSteps) => patch({ workSteps })} />
          <NumberField label="Steps on leave" value={profile.homeSteps} limits={LIMITS.homeSteps} onChange={(homeSteps) => patch({ homeSteps })} />
        </div>
      </More>
      <More title="Gym equipment">
        <button
          type="button"
          role="switch"
          aria-checked={profile.jointFriendly}
          onClick={() => patch({ jointFriendly: !profile.jointFriendly })}
          className={`mb-5 flex w-full items-center gap-4 rounded border-2 p-3 text-left ${profile.jointFriendly ? 'border-amber bg-carbon' : 'border-rail'}`}
        >
          <span className="flex-1 font-semibold">Go easy on my knees, elbows and back</span>
          <span className="font-semibold">{profile.jointFriendly ? 'On' : 'Off'}</span>
        </button>
        <div className="space-y-6">
          <KitPicker title="When you are away" value={profile.workEquipment} onChange={(workEquipment) => patch({ workEquipment })} />
          <KitPicker title="At home" value={profile.homeEquipment} onChange={(homeEquipment) => patch({ homeEquipment })} />
        </div>
      </More>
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

  const count = mode === 'read' ? PAGES_PER_VOLUME : SIDES.length;
  const pageMm = mode === 'read' ? 148.5 : 297;
  const scale = Math.min(width, mode === 'read' ? 620 : 1100) / (pageMm * PX_PER_MM);
  const side = SIDES[Math.min(index, SIDES.length - 1)];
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
            <li>11 sheets: fold in half and staple on the fold</li>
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
              ? `Page ${index + 1} of ${PAGES_PER_VOLUME}`
              : `Sheet ${side.sheet} of 11, ${side.side}: pages ${side.left} and ${side.right}`}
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

export default function App() {
  const [initial] = useState<AppData>(loadData);
  const [profile, setProfile] = useState<UserProfile>(initial.profile);
  const [workouts, setWorkouts] = useState<WorkoutLogs>(initial.workouts);
  const [galley, setGalley] = useState<GalleyLogs>(initial.galley);
  const [saveFailed, setSaveFailed] = useState(false);

  const [started, setStarted] = useState(false);
  const [home, setHome] = useState(false);
  const [tab, setTab] = useState<Tab>('today');
  const [volume, setVolume] = useState<Volume>(1);
  const [dated, setDated] = useState(true);

  const [today, setToday] = useState(() => currentDay(initial.profile.shiftStart, initial.profile.shiftHours));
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

  // Move on to the next day if the app is left open or brought back from the background.
  useEffect(() => {
    const refresh = () => setToday(currentDay(profile.shiftStart, profile.shiftHours));
    refresh();
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [profile.shiftStart, profile.shiftHours]);

  const targets = useMemo(() => calcTargets(profile), [profile]);
  const schedule = useMemo(() => buildSchedule(profile), [profile]);
  const todayPlan = schedule.find((d) => d.iso === today);
  const openDay = schedule.find((d) => d.iso === (pickedDay ?? today)) ?? schedule[0];
  const finished = today > schedule[69].iso;

  const done = useMemo(() => {
    const inPlan = new Set(schedule.map((d) => d.iso));
    return new Set(Object.keys(workouts).filter((iso) => inPlan.has(iso) && Object.values(workouts[iso]).some((l) => l?.done)));
  }, [workouts, schedule]);

  const patch = (p: Partial<UserProfile>) => setProfile((prev) => sanitiseProfile({ ...prev, ...p }));
  const restore = (d: AppData) => {
    setProfile({ ...d.profile, ready: true });
    setWorkouts(d.workouts);
    setGalley(d.galley);
    setPickedDay(null);
    setHome(false);
  };
  const show = (next: Tab) => {
    setTab(next);
    if (next !== 'today') setPickedDay(null);
    window.scrollTo(0, 0);
  };

  const book: BookletProps = { profile, targets, schedule, volume, dated };

  if (!profile.ready || home) {
    return started && !profile.ready ? (
      <div className="min-h-screen bg-carbon text-white">
        <FirstRun profile={profile} patch={patch} onExit={() => setStarted(false)} />
      </div>
    ) : (
      <Welcome
        ready={profile.ready}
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
              <Button kind="main" onClick={() => patch({ startDate: mondayOf(today) })}>
                Start another 70 days
              </Button>
            </div>
          )}
          {tab === 'today' && today < schedule[0].iso && !pickedDay && (
            <p className="mx-auto mb-4 max-w-2xl text-amber">Your plan starts on Monday {formatDate(schedule[0].iso)}. This is day 1.</p>
          )}

          {tab === 'today' && (
            <TodayTab
              key={`${openDay.iso}-${openDay.session}-${openDay.gym}`}
              profile={profile}
              day={openDay}
              schedule={schedule}
              today={today}
              targets={targets}
              workouts={workouts}
              onDay={setPickedDay}
              onFood={() => show('food')}
              onLog={(iso, session, log) => setWorkouts((prev) => ({ ...prev, [iso]: { ...prev[iso], [session]: log } }))}
            />
          )}
          {tab === 'food' && (
            <FoodTab
              profile={profile}
              patch={patch}
              targets={targets}
              schedule={schedule}
              day={todayPlan ?? schedule[0]}
              log={galley[today] ?? {}}
              onLog={(log) => setGalley((prev) => ({ ...prev, [today]: log }))}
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
              onOpen={(iso) => {
                show('today');
                setPickedDay(iso);
              }}
            />
          )}
          {tab === 'settings' && <SettingsTab profile={profile} patch={patch} targets={targets} data={{ profile, workouts, galley }} restore={restore} />}
          {tab === 'booklet' && <BookletTab book={book} setVolume={setVolume} setDated={setDated} onBack={() => show('plan')} />}
        </main>
      </div>

      {tab === 'booklet' && <PrintableBooklet {...book} />}
    </>
  );
}
