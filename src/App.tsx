import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { GALLEY_FOOD_DATABASE, WORKOUT_TEMPLATES } from './data/equipmentMap';
import { CIRCUITS, KB_SESSIONS, kbSession, sessionWord } from './data/kettlebells';
import type { KbGroup, KbSession } from './data/kettlebells';
import type { EquipmentItem, SessionId } from './data/equipmentMap';
import { AISLES, ALLERGENS, HEALTH_NOTE, KEEP_TEXT, SUPPLEMENTS, SUPPLEMENT_SAFETY } from './data/menus';
import type { MenuChoice } from './data/menus';
import { Icon } from './components/Art';
import { MoveDemo, Player } from './components/MoveDemo';
import { filmOfSession } from './lib/moves';
import type { IconName } from './components/Art';
import { BookletPage, BookletSheet, PrintableBooklet, pagesIn, sidesOf } from './components/Booklet';
import type { BookletProps, Volume } from './components/Booklet';
import { Emblem } from './components/Logo';
import { PhotoPrompt } from './components/Photos';
import { Welcome } from './components/Welcome';
import {
  EQUIPMENT_OPTIONS, LIMITS, ROTATIONS, ROTATION_KEYS, WEEKDAYS, buildSchedule, calcTargets,
  KB_LOG, cleanNumber, currentDay, dailyPlan, dayTimes, emptySets, formatDate, isHome, isIsoDate, lastSets, loadData, makeBackup, mealText, menuForDay,
  movementsFor, nextBlockPhotos, parseBackup, planLabel, roadFood, routineMoves, portionText, sanitiseProfile, saveData, shoppingList, toClockAfter, todayIso
} from './lib/engine';
import type {
  AppData, DayPlan, FoodEntry, GalleyLogs, Routine, LogKey, Macros, Movement, Photos, PlanType, PlanStep, ScaledMeal, SessionLog, Track, TravelSession, Trip, UserProfile,
  WorkoutLogs
} from './lib/engine';

import { Added, AddFood, DayTotals, addMacros } from './components/Food';
import { ExerciseSheet, LibrarySheet, RoutineEditor, SwapSheet } from './components/Library';
import { Dashboard } from './components/Dashboard';
import { NewMedals } from './components/Medals';
import { ProgressTab } from './components/Progress';
import type { ProgressPart } from './components/Progress';
import { medals } from './lib/challenges';
import type { Medal } from './lib/challenges';
import { ROAD_RULES } from './data/travel';
import type { RoadPicks } from './data/travel';
import { Workout } from './components/Workout';
import { LIBRARY } from './lib/library';
import { isLogged, started as hasSets } from './lib/tracking';
import { Button, Choice, MealMacros, More, NumberField, Panel, Row, Sheet, Still, WatchHow, clock, num, setText } from './components/ui';

type Tab = 'day' | 'today' | 'train' | 'food' | 'progress' | 'settings' | 'plan' | 'booklet';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'today', label: 'Dashboard', icon: 'today' },
  { id: 'plan', label: 'Plan', icon: 'calendar' },
  { id: 'train', label: 'Train', icon: 'train' },
  { id: 'food', label: 'Food', icon: 'food' },
  { id: 'progress', label: 'Progress', icon: 'chart' }
];

type Patch = (p: Partial<UserProfile>) => void;

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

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
      <TravelFields profile={profile} patch={patch} />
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
      <KbCount profile={profile} patch={patch} />
    </div>
  );
}

const TRAIN_ON_TRAVEL: { id: TravelSession; label: string }[] = [{ id: 'none', label: 'No' }, { id: 'kb', label: 'Kettlebells' }, { id: 'circuit', label: 'Circuit, no equipment' }, { id: 'gym', label: 'Gym workout' }];

/** Train or not, when, and the hours with no kitchen. Used for all travel days and for a single one. */
function TripFields({ trip, onChange }: { trip: Trip; onChange: (t: Partial<Trip>) => void }) {
  const clockField = (label: string, key: 'at' | 'from' | 'to') => (
    <label className="block text-dim">
      <span className="mb-1 block">{label}</span>
      <input type="time" className="field" value={trip[key]} onChange={(e) => e.target.value && onChange({ [key]: e.target.value })} />
    </label>
  );
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 font-semibold">Train on travel days?</p>
        <Choice<TravelSession> label="Train on travel days" value={trip.session} options={TRAIN_ON_TRAVEL} onChange={(session) => onChange({ session })} />
        {trip.session !== 'none' && (
          <>
            <div className="mt-3 max-w-[180px]">{clockField('Start at', 'at')}</div>
            <p className="mt-2 text-sm text-dim">{trip.session === 'gym' ? 'Your next planned workout, about 55 minutes.' : '20 to 30 minutes.'}{trip.session === 'kb' ? ' If there is no kettlebell where you wake up, you get the circuit.' : ''}</p>
          </>
        )}
      </div>
      <div>
        <p className="mb-1 font-semibold">When can’t you cook?</p>
        <p className="mb-2 text-sm text-dim">For meals in these hours you get food to pack, or to buy on the way.</p>
        <div className="grid max-w-sm grid-cols-2 gap-3">{clockField('From', 'from')}{clockField('Until', 'to')}</div>
      </div>
    </div>
  );
}

/** Tap any of the 70 days to make it a travel day. */
function TravelFields({ profile, patch }: { profile: UserProfile; patch: Patch }) {
  const days = useMemo(() => buildSchedule(profile), [profile]);
  const home = isHome(profile);
  const count = days.filter((d) => d.travel).length;
  return (
    <div className="space-y-6 border-t border-rail pt-5">
      <div>
        <p className="text-lg font-semibold">Your travel days</p>
        <p className="mb-3 mt-1 text-sm text-dim">Tap the days you travel.{home ? '' : ' White dots are days at work.'}</p>
        <div className="space-y-1">
          <div className="grid grid-cols-[46px_repeat(7,minmax(0,1fr))] gap-1 text-center text-xs text-dim"><span />{days.slice(0, 7).map((d) => <span key={d.iso}>{d.weekday.slice(0, 1)}</span>)}</div>
          {Array.from({ length: 10 }, (_, w) => (
            <div key={w} className="grid grid-cols-[46px_repeat(7,minmax(0,1fr))] items-center gap-1">
              <span className="text-xs text-dim">{formatDate(days[w * 7].iso)}</span>
              {days.slice(w * 7, w * 7 + 7).map((d) => (
                <button key={d.iso} type="button" aria-pressed={d.travel} aria-label={`Travel on ${d.weekday} ${formatDate(d.iso)}`} onClick={() => patch({ travelDates: { ...profile.travelDates, [d.iso]: !d.travel } })} className={`relative h-10 rounded text-sm font-semibold ${d.travel ? 'bg-amber text-carbon' : 'bg-raised hover:bg-rail'}`}>
                  {Number(d.iso.slice(8))}
                  {!home && d.type === 'shift' && <span className={`absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full ${d.travel ? 'bg-carbon' : 'bg-white'}`} />}
                </button>
              ))}
            </div>
          ))}
        </div>
        <p className="mt-2 text-sm text-dim">{count ? `${count} travel day${count === 1 ? '' : 's'}` : 'No travel days'}</p>
      </div>
      {!home && (
        <details className="more">
          <summary className="flex min-h-[44px] cursor-pointer items-center gap-2 font-semibold"><Icon name="right" className="chevron h-4 w-4 shrink-0" /> Repeat them every rotation</summary>
          <div className="space-y-4 pt-3">
            <div>
              <p className="mb-2 text-dim">Going to work, I travel</p>
              <Choice<UserProfile['travelOut']> label="Going to work" value={profile.travelOut} options={[{ id: 'none', label: 'No travel day' }, { id: 'before', label: 'The day before I start' }, { id: 'first', label: 'On my first day' }]} onChange={(travelOut) => patch({ travelOut, travelDates: {} })} />
            </div>
            <div>
              <p className="mb-2 text-dim">Going home, I travel</p>
              <Choice<UserProfile['travelBack']> label="Going home" value={profile.travelBack} options={[{ id: 'none', label: 'No travel day' }, { id: 'last', label: 'On my last day' }, { id: 'after', label: 'The day after I finish' }]} onChange={(travelBack) => patch({ travelBack, travelDates: {} })} />
            </div>
          </div>
        </details>
      )}
      {count > 0 && (
        <>
          <TripFields trip={{ session: profile.travelSession, at: profile.travelAt, from: profile.noCookFrom, to: profile.noCookTo }} onChange={(t) => patch({ ...(t.session ? { travelSession: t.session } : {}), ...(t.at ? { travelAt: t.at } : {}), ...(t.from ? { noCookFrom: t.from } : {}), ...(t.to ? { noCookTo: t.to } : {}) })} />
          <p className="text-sm text-dim">You can change any single travel day in Train.</p>
        </>
      )}
    </div>
  );
}

/** How many kettlebell sessions a week, wherever there is a kettlebell. */
function KbCount({ profile, patch }: { profile: UserProfile; patch: Patch }) {
  const home = isHome(profile);
  if (!profile.homeEquipment.includes('kettlebells') && (home || !profile.workEquipment.includes('kettlebells'))) return null;
  const free = 7 - profile.trainDays.length - 1;
  return (
    <div>
      <p className="mb-2 text-dim">Kettlebell sessions a week, 20 to 30 minutes each</p>
      <div role="group" aria-label="Kettlebell sessions a week" className="grid max-w-md grid-cols-7 gap-1.5">
        {[0, 1, 2, 3, 4, 5, 6].map((n) => (
          <button key={n} type="button" aria-pressed={n === profile.kbPerWeek} aria-label={n ? String(n) : 'None'} onClick={() => patch({ kbPerWeek: n })} className={`min-h-[48px] rounded font-semibold ${n === profile.kbPerWeek ? 'bg-white text-carbon' : 'bg-raised hover:bg-rail'}`}>{n}</button>
        ))}
      </div>
      {home && profile.kbPerWeek > free && <p className="mt-2 text-sm text-dim">{free > 0 ? `${free} on days between workouts, the rest` : 'They go'} on the morning of a workout day, so you keep one full rest day.</p>}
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
      <TravelFields profile={profile} patch={patch} />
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
      <KbCount profile={profile} patch={patch} />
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
        <Emblem className="h-14 w-auto" />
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
const WORKOUT_WORD: Record<SessionId, string> = { chest_biceps: 'Chest', shoulders_triceps: 'Delts', back: 'Back', legs: 'Legs', core: 'Core', full_body: 'Full' };
const PLACE = { shift: 'At work', leave: 'At home' } as const;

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
    ['Timed', 'Follow the clock.'],
    ['No equipment', 'Bodyweight only, for travel days or a small room.']
  ];
  return (
    <div className="space-y-5">
      {groups.map(([g, text]) => (
        <div key={g}>
          <p className="font-semibold">{g}</p>
          <p className="mb-2 text-sm text-dim">{text}</p>
          <ul className="space-y-2">
            {[...KB_SESSIONS, ...CIRCUITS].filter((x) => x.group === g).map((x) => (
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
function KbRunner({ session, early, done, log, last, onDone, onClose }: { session: KbSession; early: boolean; done: boolean; log?: SessionLog; /** Bell used last time. */ last: string; onDone: (sets: SessionLog['sets']) => void; onClose: () => void }) {
  const [bell, setBell] = useState(last);
  const bare = session.group === 'No equipment';
  // Timed sessions have no fixed number of sets, so only their weight is kept.
  const build = (kg: string): SessionLog['sets'] => Object.fromEntries(session.items.map((x) => [x.move, emptySets().map((e, i) => (i < (session.group === 'Foundation' ? 3 : session.group === 'Timed' ? 1 : rounds) ? { kg: bare ? '' : kg, reps: x.reps.match(/\d+/)?.[0] ?? '1' } : e))]));
  const shown = Object.keys(log?.sets ?? {}).length ? (log as SessionLog).sets : null;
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
    onDone(build(bell));
  };
  /** Changes one exercise's weight in the log. */
  const weigh = (move: string, kg: string) => shown && onDone({ ...shown, [move]: shown[move].map((x) => (isLogged(x) ? { ...x, kg } : x)) });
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
        <p className="font-semibold">{sessionWord(session)}</p>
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
            {shown && (
              <table className="mt-6 w-full text-left">
                <thead><tr className="text-sm text-dim"><th className="pb-1 font-normal">Exercise</th><th className="pb-1 text-center font-normal">Sets</th>{!bare && <th className="w-20 pb-1 text-center font-normal">kg</th>}</tr></thead>
                <tbody>
                  {session.items.filter((x) => shown[x.move]).map((x) => (
                    <tr key={x.move} className="border-t border-rail">
                      <td className="py-2 pr-2 font-semibold leading-tight">{short(x.move)}</td>
                      <td className="whitespace-nowrap px-2 text-center tabular-nums">{session.group === 'Timed' ? 'Timed' : `${shown[x.move].filter(isLogged).length} × ${shown[x.move].find(isLogged)?.reps}`}</td>
                      {!bare && <td><input aria-label={`${short(x.move)} weight in kg`} inputMode="decimal" className="h-11 w-full rounded bg-raised text-center text-lg font-semibold" value={shown[x.move].find(isLogged)?.kg ?? ''} placeholder="–" onChange={(e) => weigh(x.move, cleanNumber(e.target.value, true))} /></td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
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
            {session.bell && (
              <>
                <h3 className="mb-1 mt-6 text-xl">Choosing your bell</h3>
                <p className="text-dim">{session.bell}</p>
                <label className="mt-3 block max-w-[180px]"><span className="mb-1 block text-dim">Your bell (kg)</span><input className="field" inputMode="decimal" value={bell} onChange={(e) => setBell(cleanNumber(e.target.value, true))} /></label>
              </>
            )}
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

/** One meal of the day, with a button to its recipe. */
/** A meal on the road: pack it, or buy the closest match in a shop or café. */
function RoadCard({ time, title, meal, picks, had, onHad }: { time: string; title: string; meal: ScaledMeal; picks: RoadPicks; had: FoodEntry[]; onHad: (f: FoodEntry) => void }) {
  const rows: [string, RoadPicks['shop']][] = [['Pack it', picks.pack], ['Supermarket or services', picks.shop], ['Café or takeaway', picks.cafe]];
  return (
    <li className="card p-3">
      <div className="flex items-start gap-3">
        <span className="w-14 shrink-0 rounded bg-carbon py-1 text-center font-semibold tabular-nums">{time}</span>
        <div><p className="text-lg font-semibold leading-tight">{title}</p><p className="text-sm text-dim">Aim for about {num(Math.round(meal.macros.kcal))} kcal and {Math.round(meal.macros.protein)} g protein</p></div>
      </div>
      <ul className="mt-3 divide-y divide-rail">
        {rows.map(([label, x]) => {
          const name = `${title}: ${x.text}`.slice(0, 60);
          const on = had.some((f) => f.name === name);
          return (
            <li key={label} className="flex items-start gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-amber">{label}</p>
                <p>{x.text}</p>
                <p className="mt-0.5 text-sm text-dim">{label === 'Pack it' ? '' : 'About '}{num(x.kcal)} kcal · {x.protein} g protein · {x.carbs} g carbs · {x.fat} g fat</p>
              </div>
              <button type="button" aria-pressed={on} aria-label={`Had: ${x.text}`} onClick={() => onHad({ name, kcal: x.kcal, protein: x.protein, carbs: x.carbs, fat: x.fat })} className={`grid h-11 w-11 shrink-0 place-items-center rounded ${on ? 'bg-amber text-carbon' : 'border-2 border-rail text-dim hover:border-white'}`}><Icon name="check" /></button>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-dim">Shop and café figures are typical. Check the label.</p>
    </li>
  );
}

function MealCard({ step, onMake, eaten, onEat }: { step: PlanStep; onMake: (m: ScaledMeal) => void; eaten?: boolean; onEat?: () => void }) {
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
        {meal && onEat && (
          <button type="button" aria-pressed={eaten} aria-label={`Eaten: ${meal.dish.name}`} onClick={onEat} className={`grid h-11 w-11 shrink-0 place-items-center rounded ${eaten ? 'bg-amber text-carbon' : 'border-2 border-rail text-dim hover:border-white'}`}>
            <Icon name="check" />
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
      {meal && (
        <button type="button" onClick={() => onMake(meal)} aria-label={`How to make ${meal.dish.name}`} className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded bg-raised font-semibold hover:bg-rail">
          How to make it
        </button>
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
          <Icon name="left" /> Back to my meals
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

type SetDay = (iso: string) => void;

/** The week around the chosen day. Tap a day to see it. */
function DayStrip({ day, schedule, today, done, onDay }: { day: DayPlan; schedule: DayPlan[]; today: string; done: Set<string>; onDay: SetDay }) {
  const [week, setWeek] = useState(day.week);
  useEffect(() => setWeek(day.week), [day.week]);
  const arrow = 'grid h-11 w-9 shrink-0 place-items-center rounded text-dim hover:text-white disabled:opacity-25';
  return (
    <div>
      <p className="mb-1 text-center text-sm text-dim">Week {week} of 10</p>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Week before" disabled={week <= 1} onClick={() => setWeek(week - 1)} className={arrow}><Icon name="left" /></button>
        <div className="grid flex-1 grid-cols-7 gap-1">
          {schedule.slice((week - 1) * 7, week * 7).map((d) => {
            const on = d.iso === day.iso;
            return (
              <button key={d.iso} type="button" aria-pressed={on} aria-label={`${d.iso === today ? 'Today, ' : ''}${d.weekday} ${formatDate(d.iso)}, ${d.session ? WORKOUT_NAME[d.session] : d.travel ? 'travel' : 'rest'}${done.has(d.iso) ? ', done' : ''}`} onClick={() => onDay(d.iso)} className={`flex min-h-[60px] flex-col items-center justify-center rounded ${on ? 'bg-raised' : 'hover:bg-plate'} ${d.iso === today ? 'outline outline-1 outline-white/60' : ''}`}>
                <span className="text-xs text-dim">{d.weekday.slice(0, 1)}</span>
                <span className="font-semibold leading-tight">{Number(d.iso.slice(8))}</span>
                <span className="mt-0.5 grid h-3 place-items-center">{done.has(d.iso) ? <Icon name="check" className="h-3.5 w-3.5 text-amber" /> : <span className={`h-1.5 w-1.5 rounded-full ${d.session || d.kb != null ? 'bg-amber' : 'bg-transparent'}`} />}</span>
              </button>
            );
          })}
        </div>
        <button type="button" aria-label="Week after" disabled={week >= 10} onClick={() => setWeek(week + 1)} className={arrow}><Icon name="right" /></button>
      </div>
    </div>
  );
}

/** Everything the Today, Train and Food screens need about the chosen day. */
interface Day {
  day: DayPlan;
  isToday: boolean;
  session: SessionId | null;
  gym: 'work' | 'home';
  moves: (Movement & { from: string })[];
  log: SessionLog;
  kb: KbSession | null;
  kbDone: boolean;
  express: boolean;
  food: Macros;
  canteen: boolean;
  steps: PlanStep[];
  meals: ScaledMeal[];
  /** The workout to offer on a day with none planned. */
  next: SessionId;
  eaten: Macros;
  times: ReturnType<typeof dayTimes>;
}

const setsIn = (moves: Movement[], log: SessionLog) => ({
  all: moves.reduce((n, m) => n + m.sets, 0),
  done: moves.reduce((n, m) => n + Math.min(m.sets, (log.sets[m.name] ?? []).filter(isLogged).length), 0)
});
const DayTitle = ({ view, home }: { view: Day; home: boolean }) => (
  <p className="text-dim">
    {view.isToday ? 'Today' : view.day.weekday}, {formatDate(view.day.iso)} · Day {view.day.day} of 70{home ? '' : ` · ${view.day.travel ? 'Travel day' : PLACE[view.day.type]}`}
  </p>
);

/** Today's training on the dashboard. There is always a workout to start. */
function TodayCard({ view, onStart, onKb, onTrain }: { view: Day; onStart: () => void; onKb: () => void; onTrain: () => void }) {
  const { session, moves, log, kb, kbDone, day, times } = view;
  const sets = setsIn(moves, log);
  return (
    <section className="card p-5">
      {session ? (
        <button type="button" onClick={onTrain} className="flex w-full items-start justify-between gap-3 text-left">
          <span>
            <span className="block text-dim">Today at {times.gym}{day.travel ? ' · travel day' : ''}</span>
            <span className="display mt-1 block text-3xl sm:text-4xl">{WORKOUT_NAME[session]}</span>
            <span className="mt-1 block text-dim">{moves.length} exercises · about {view.express ? 35 : 55} minutes</span>
          </span>
          <Icon name="right" className="mt-1 h-5 w-5 shrink-0 text-dim" />
        </button>
      ) : (
        <div>
          <p className="display text-3xl sm:text-4xl">{day.travel ? 'Travel day' : kb ? sessionWord(kb) : 'Rest day'}</p>
          <p className="mt-1 text-dim">{kb ? '' : 'Nothing planned. '}Want to do a full workout? {WORKOUT_NAME[view.next]} is next.</p>
        </div>
      )}
      {kb && (
        <div className={`flex items-center justify-between gap-4 ${session ? 'mt-4 border-t border-rail pt-4' : 'mt-4'}`}>
          <div>
            <p className="text-sm text-dim">{times.kb ? `${times.kb} · ` : ''}{kb.minutes} minutes</p>
            <p className="font-semibold">{kb.name}</p>
          </div>
          {kbDone ? <Button icon="check" onClick={onKb}>Done</Button> : <Button kind={session ? 'plain' : 'main'} onClick={onKb}>Start</Button>}
        </div>
      )}
      <div className="mt-4 flex gap-2 overflow-hidden" aria-hidden="true">
        {moves.slice(0, 5).map((m) => <Still key={m.name} name={m.name} className="aspect-[5/4] min-w-0 flex-1" />)}
      </div>
      {log.done ? (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-lg font-semibold text-amber"><Icon name="check" /> Done</p>
          <Button onClick={onStart}>See my workout</Button>
        </div>
      ) : (
        <button type="button" onClick={onStart} className={`mt-4 min-h-[60px] w-full rounded text-lg font-bold ${session || !kb || kbDone ? 'bg-amber text-carbon hover:bg-white' : 'bg-raised hover:bg-rail'}`}>{sets.done ? `Carry on (${sets.done} of ${sets.all} sets)` : 'Start workout'}</button>
      )}
    </section>
  );
}

/** One day on its own page: every time from waking to bed. */
function DayTab({ view, profile, ate, onEat, onStart, onKb, onFood, onTrain, onPlan, onDay }: {
  view: Day;
  profile: UserProfile;
  ate: string[];
  onEat: (slot: string) => void;
  onStart: () => void;
  onKb: () => void;
  onFood: () => void;
  onTrain: () => void;
  onPlan: () => void;
  onDay: (n: number) => void;
}) {
  const { day, steps, session, moves, kb, kbDone, log, food, canteen, times } = view;
  const [making, setMaking] = useState<ScaledMeal | null>(null);
  const home = isHome(profile);
  const arrow = 'grid h-12 w-12 shrink-0 place-items-center rounded bg-raised hover:bg-rail disabled:opacity-30';
  const sets = setsIn(moves, log);
  const body = (x: PlanStep): ReactNode => {
    const meal = x.meal;
    if (x.kind === 'workout' && session)
      return (
        <>
          <p className="text-lg font-semibold leading-tight">{WORKOUT_NAME[session]}</p>
          <p className="text-sm text-dim">Until about {toClockAfter(x.time, view.express ? 45 : 60)} · {view.gym === 'work' && !home ? 'gym at work' : 'at home'}</p>
          <ul className="mt-2 space-y-1">
            {moves.map((m) => <li key={m.name} className="flex justify-between gap-3"><span>{m.name}</span><span className="shrink-0 text-dim">{m.setsReps}</span></li>)}
          </ul>
          <p className="mt-2 text-sm text-dim">{x.lines.join(' ')}</p>
          <button type="button" onClick={onStart} className={`mt-3 min-h-[52px] w-full rounded font-bold ${log.done ? 'bg-raised hover:bg-rail' : 'bg-amber text-carbon hover:bg-white'}`}>{log.done ? 'See my workout' : sets.done ? `Carry on (${sets.done} of ${sets.all} sets)` : 'Start workout'}</button>
        </>
      );
    if (x.kind === 'kb' && kb)
      return (
        <>
          <p className="text-lg font-semibold leading-tight">{kb.name}</p>
          <p className="text-sm text-dim">Until about {toClockAfter(x.time, 30)}</p>
          <p className="mt-2 text-sm text-dim">{kb.items.map((i) => i.move).join(', ')}</p>
          <button type="button" onClick={onKb} className={`mt-3 min-h-[52px] w-full rounded font-bold ${kbDone || session ? 'bg-raised hover:bg-rail' : 'bg-amber text-carbon hover:bg-white'}`}>{kbDone ? 'Done: see my session' : 'Start'}</button>
        </>
      );
    if (meal?.road) {
      const r = roadFood(profile, meal, view.meals);
      return (
        <>
          <p><span className="font-semibold">Pack:</span> {r.pack.text}</p>
          <p className="mt-1"><span className="font-semibold">Or buy:</span> {r.shop.text}</p>
          <p className="mt-1 text-sm text-dim">Aim for about {num(Math.round(meal.macros.kcal))} kcal and {Math.round(meal.macros.protein)} g protein</p>
          <button type="button" onClick={onFood} className="min-h-[44px] text-sm font-semibold text-dim hover:text-white">More choices in Food</button>
        </>
      );
    }
    if (meal)
      return (
        <>
          <p className="text-lg font-semibold leading-tight">{meal.dish.name}</p>
          <p className="mt-1">{mealText(meal)}</p>
          <p className="mt-1 text-sm text-dim">{num(Math.round(meal.macros.kcal))} kcal · {Math.round(meal.macros.protein)} g protein · {Math.round(meal.macros.carbs)} g carbs · {Math.round(meal.macros.fat)} g fat</p>
          {meal.batch && <p className="mt-1 text-sm font-semibold">{meal.batch === 'first' ? 'Make two: this one and tomorrow’s.' : 'You made this one yesterday.'}</p>}
          {x.supplements && <p className="mt-1 text-sm text-dim">With it: creatine 5 g, vitamin D3 10 micrograms.</p>}
          <button type="button" onClick={() => setMaking(meal)} aria-label={`How to make ${meal.dish.name}`} className="min-h-[44px] text-sm font-semibold text-dim hover:text-white">How to make it</button>
        </>
      );
    return (
      <>
        {x.lines.map((l) => <p key={l} className="text-dim">{l}</p>)}
        {x.aim && <p className="mt-1 text-sm text-dim">Aim for about {num(Math.round(x.aim.kcal))} kcal and {Math.round(x.aim.protein)} g protein</p>}
      </>
    );
  };
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <button type="button" onClick={onPlan} className="flex min-h-[44px] items-center gap-2 font-semibold text-dim hover:text-white"><Icon name="left" /> All 70 days</button>
      <header>
        <div className="flex items-center justify-between gap-3">
          <button type="button" aria-label="Day before" disabled={day.day <= 1} onClick={() => onDay(day.day - 1)} className={arrow}><Icon name="left" /></button>
          <div className="text-center">
            <h1 className="display text-4xl">Day {day.day}</h1>
            <p className="mt-1 text-dim">{day.weekday}, {formatDate(day.iso)}{home ? (day.travel ? ' · Travel day' : '') : ` · ${day.travel ? 'Travel day' : PLACE[day.type]}`}</p>
          </div>
          <button type="button" aria-label="Day after" disabled={day.day >= 70} onClick={() => onDay(day.day + 1)} className={arrow}><Icon name="right" /></button>
        </div>
        <dl className="mt-5 grid grid-cols-4 gap-2 text-center">
          {[[times.wake, 'wake up'], [num(food.kcal), 'kcal'], [`${food.protein} g`, 'protein'], [times.bed, 'bed']].map(([v, k]) => (
            <div key={k} className="card flex flex-col-reverse px-1 py-3"><dt className="text-sm text-dim">{k}</dt><dd className="font-bold tabular-nums">{v}</dd></div>
          ))}
        </dl>
      </header>
      <ol className="card divide-y divide-rail px-4">
        {steps.map((x) => {
          const slot = x.meal && !x.meal.road ? x.meal.slot : null;
          const train = x.kind === 'workout' || x.kind === 'kb';
          const plain = !x.meal && !x.aim && !train;
          return (
            <li key={x.title + x.time} className="flex gap-3 py-4">
              <span className={`w-[52px] shrink-0 text-lg font-bold leading-snug tabular-nums ${train ? 'text-amber' : ''}`}>{x.time}</span>
              <div className="min-w-0 flex-1">
                <p className={plain ? 'text-lg font-semibold leading-snug' : 'text-sm leading-[1.6] text-dim'}>{x.title}</p>
                {body(x)}
              </div>
              {slot && !canteen && (
                <button type="button" aria-pressed={ate.includes(slot)} aria-label={`Eaten: ${x.meal?.dish.name}`} onClick={() => onEat(slot)} className={`grid h-11 w-11 shrink-0 place-items-center rounded ${ate.includes(slot) ? 'bg-amber text-carbon' : 'border-2 border-rail text-dim hover:border-white'}`}><Icon name="check" /></button>
              )}
            </li>
          );
        })}
      </ol>
      <Button onClick={onTrain}>Change this day’s training</Button>
      {making && <Recipe meal={making} onClose={() => setMaking(null)} />}
    </div>
  );
}

function TrainTab({ view, profile, workouts, strip, track, setTrack, kit, own, onStart, onKb, onPick, onGym, onTravel, onTrip, onSwap, onRoutine, onKbPick, onPlan }: {
  view: Day;
  profile: UserProfile;
  workouts: WorkoutLogs;
  strip: ReactNode;
  track: Track;
  setTrack: (t: Track) => void;
  kit: EquipmentItem[];
  /** Log of an own routine on this day. */
  own: (r: Routine) => SessionLog | undefined;
  onStart: () => void;
  onKb: () => void;
  onPick: (s: SessionId) => void;
  onGym: (g: 'work' | 'home') => void;
  onTravel: (on: boolean) => void;
  onTrip: (t: Partial<Trip>) => void;
  onSwap: (from: string, to: string | null, always: boolean) => void;
  onRoutine: (id: string) => void;
  onKbPick: (s: KbSession) => void;
  onPlan: () => void;
}) {
  const { session, moves, log, kb, kbDone, day } = view;
  const [sheet, setSheet] = useState<{ kind: 'info' | 'swap'; name: string } | { kind: 'library' | 'edit'; name?: string } | null>(null);
  const [editing, setEditing] = useState<Routine | null>(null);
  const [kbs, setKbs] = useState(false);
  const sets = setsIn(moves, log);
  const at = sheet?.name ? moves.find((m) => m.name === sheet.name) : undefined;
  const note = (n: string, t: string) => setTrack({ ...track, notes: { ...track.notes, [n]: t } });
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="space-y-5">
        {strip}
        <DayTitle view={view} home={isHome(profile)} />
      </div>
      <section>
        <h1 className="display text-3xl sm:text-4xl">{session ? WORKOUT_NAME[session] : day.travel ? 'Travel day' : 'Rest day'}</h1>
        {!session && <p className="mt-1 text-dim">{kb ? 'No gym workout planned' : 'Nothing planned'}. To train anyway, {WORKOUT_NAME[view.next].toLowerCase()} is next.</p>}
        {(
          <>
            <p className="mt-1 text-dim">{moves.length} exercises · {sets.all} sets · about {view.express ? 35 : 55} minutes{view.express ? ' · short session before work' : ''}</p>
            <ol className="card mt-4 divide-y divide-rail px-3">
              {moves.map((m) => {
                const last = lastSets(workouts, day.iso, m.name);
                const n = (log.sets[m.name] ?? []).filter(isLogged).length;
                return (
                  <li key={m.name}>
                    <button type="button" onClick={() => setSheet({ kind: 'info', name: m.name })} className="flex w-full items-center gap-3 py-2.5 text-left">
                      <Still name={m.name} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold leading-tight">{m.name}</span>
                        <span className="block text-sm text-dim">{m.setsReps}{last ? ` · last time ${setText(last.sets[0], /sec/.test(m.setsReps))}` : ''}</span>
                      </span>
                      {n >= m.sets ? <Icon name="check" className="h-5 w-5 shrink-0 text-amber" /> : <Icon name="right" className="h-5 w-5 shrink-0 text-dim" />}
                    </button>
                  </li>
                );
              })}
            </ol>
            <button type="button" onClick={onStart} className={`mt-4 min-h-[60px] w-full rounded text-lg font-bold ${log.done ? 'bg-raised hover:bg-rail' : 'bg-amber text-carbon hover:bg-white'}`}>
              {log.done ? 'See my workout' : sets.done ? `Carry on (${sets.done} of ${sets.all} sets)` : 'Start workout'}
            </button>
          </>
        )}
        <div className="mt-3">
          <More title="Change the workout">
            <Choice<string> label="Workout" value={session ?? ''} options={WORKOUT_TEMPLATES.map((t) => ({ id: t.id, label: WORKOUT_NAME[t.id] }))} onChange={(id) => onPick(id as SessionId)} />
            {!isHome(profile) && (
              <div className="mt-4">
                <p className="mb-2 text-dim">Where</p>
                <Choice<'work' | 'home'> label="Gym" value={view.gym} options={[{ id: 'work', label: 'Gym at work' }, { id: 'home', label: 'At home' }]} onChange={onGym} />
              </div>
            )}
          </More>
        </div>
        <div className="card mt-2">
          <button type="button" role="switch" aria-checked={day.travel} onClick={() => onTravel(!day.travel)} className="flex min-h-[60px] w-full items-center gap-4 px-5 text-left">
            <span className="flex-1 text-lg font-semibold">I’m travelling this day</span>
            <span className={`relative h-8 w-14 shrink-0 rounded-full ${day.travel ? 'bg-amber' : 'bg-rail'}`}><span className={`absolute top-1 h-6 w-6 rounded-full bg-white ${day.travel ? 'right-1' : 'left-1'}`} /></span>
          </button>
          {day.trip && <div className="px-5 pb-5 pt-2"><TripFields trip={day.trip} onChange={onTrip} /></div>}
        </div>
      </section>

      {kb && (
        <section>
          <h2 className="mb-2 text-2xl">{day.travel ? `${sessionWord(kb)} before you travel` : `${sessionWord(kb)} today`}</h2>
          <div className="card flex items-center justify-between gap-4 p-4">
            <div><p className="font-semibold">{kb.name}</p><p className="text-sm text-dim">{kb.minutes} minutes</p></div>
            {kbDone ? <Button icon="check" onClick={onKb}>Done</Button> : <Button kind={session ? 'plain' : 'main'} onClick={onKb}>Start</Button>}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-2xl">My routines</h2>
        {track.routines.length > 0 ? (
          <ul className="space-y-2">
            {track.routines.map((r) => {
              const l = own(r);
              return (
                <li key={r.id} className="card p-4">
                  <p className="text-lg font-semibold leading-tight">{r.name}</p>
                  <p className="text-sm text-dim">{r.moves.map((m) => m.name).join(', ')}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <Button onClick={() => onRoutine(r.id)}>{l?.done ? 'See it' : l ? 'Carry on' : 'Start'}</Button>
                    <Button onClick={() => { setEditing(r); setSheet({ kind: 'edit' }); }}>Edit</Button>
                    {l?.done && <span className="ml-auto flex items-center gap-1 font-semibold text-amber"><Icon name="check" /> Done</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-dim">Build your own workout from any of the exercises.</p>
        )}
        <div className="mt-3"><Button icon="plus" onClick={() => { setEditing(null); setSheet({ kind: 'edit' }); }}>New routine</Button></div>
      </section>

      <section className="space-y-2">
        <h2 className="mb-2 text-2xl">More</h2>
        <Row title="Exercise library" text={`${LIBRARY.length} exercises with videos`} icon={<Icon name="train" className="h-6 w-6 text-amber" />} onClick={() => setSheet({ kind: 'library' })} />
        <Row title="Kettlebells and circuits" text={`${KB_SESSIONS.length + CIRCUITS.length} sessions of 20 to 30 minutes`} icon={<Icon name="train" className="h-6 w-6 text-amber" />} onClick={() => setKbs(true)} />
        <Row title="All 70 days" text="Your calendar and printable logbook" icon={<Icon name="calendar" className="h-6 w-6 text-amber" />} onClick={onPlan} />
      </section>

      {kbs && <Sheet title="Kettlebells and circuits" onClose={() => setKbs(false)}><KbLibrary now={kb?.id} onPick={(x) => { setKbs(false); onKbPick(x); }} /></Sheet>}
      {sheet?.kind === 'library' && <LibrarySheet kit={kit} onOpen={(n) => setSheet({ kind: 'library', name: n })} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'library' && sheet.name && <ExerciseSheet name={sheet.name} logs={workouts} note={track.notes[sheet.name]} onNote={(t) => note(sheet.name as string, t)} onClose={() => setSheet({ kind: 'library' })} />}
      {sheet?.kind === 'info' && <ExerciseSheet name={sheet.name as string} logs={workouts} note={track.notes[sheet.name as string]} onNote={(t) => note(sheet.name as string, t)} onSwap={() => setSheet({ kind: 'swap', name: sheet.name as string })} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'swap' && at && (
        <SwapSheet name={at.name} kit={kit} taken={moves.map((m) => m.name)} swapped={at.from !== at.name} onSwap={(to, always) => { onSwap(at.from, to, always); setSheet(null); }} onUndo={() => { onSwap(at.from, null, true); setSheet(null); }} onClose={() => setSheet(null)} />
      )}
      {sheet?.kind === 'edit' && (
        <RoutineEditor
          routine={editing}
          kit={kit}
          onSave={(r) => { setTrack({ ...track, routines: editing ? track.routines.map((x) => (x.id === r.id ? r : x)) : [...track.routines, r] }); setSheet(null); }}
          onDelete={editing ? () => { setTrack({ ...track, routines: track.routines.filter((x) => x.id !== editing.id) }); setSheet(null); } : undefined}
          onClose={() => setSheet(null)}
        />
      )}
    </div>
  );
}

function FoodTab({ view, profile, patch, strip, list, track, setTrack, galleyLog, onGalley }: { view: Day; profile: UserProfile; patch: Patch; strip: ReactNode; list: ReturnType<typeof shoppingList>; track: Track; setTrack: (t: Track) => void; galleyLog: Record<string, number>; onGalley: (l: Record<string, number>) => void }) {
  const { day, food, eaten, steps, canteen } = view;
  const [making, setMaking] = useState<ScaledMeal | null>(null);
  const [adding, setAdding] = useState(false);
  const [shop, setShop] = useState(false);
  const ate = track.eaten[day.iso] ?? [];
  const added = track.food[day.iso] ?? [];
  const recent = useMemo(() => {
    const seen = new Map<string, FoodEntry>();
    Object.keys(track.food).sort().reverse().forEach((d) => [...track.food[d]].reverse().forEach((f) => !seen.has(f.name) && seen.set(f.name, f)));
    return [...seen.values()];
  }, [track.food]);
  const tick = (slot: string) => setTrack({ ...track, eaten: { ...track.eaten, [day.iso]: ate.includes(slot) ? ate.filter((x) => x !== slot) : [...ate, slot] } });
  const setFood = (l: FoodEntry[]) => setTrack({ ...track, food: { ...track.food, [day.iso]: l } });
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {strip}
      <DayTitle view={view} home={isHome(profile)} />
      <section className="card p-5"><DayTotals eaten={eaten} target={food} /></section>
      <section>
        <h1 className="mb-3 text-2xl">Meals</h1>
        {day.trip && view.meals.some((m) => m.road) && (
          <div className="mb-3 rounded border border-amber p-4">
            <p className="font-semibold">Travel day: no kitchen from {day.trip.from} to {day.trip.to}</p>
            <p className="mt-1 text-sm text-dim">Each meal below has food to pack, or to buy on the way.</p>
            <details className="more">
              <summary className="mt-1 flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-dim"><Icon name="right" className="chevron h-4 w-4 shrink-0" />Travel food tips</summary>
              <ul className="list-disc space-y-1 pl-5 text-sm text-dim">{ROAD_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
            </details>
          </div>
        )}
        <ol className="space-y-3">
          {steps.filter((x) => x.kind === 'meal').map((x) => x.meal?.road ? <RoadCard key={x.title + x.time} time={x.time} title={x.title} meal={x.meal} picks={roadFood(profile, x.meal, view.meals)} had={added} onHad={(f) => setFood(added.some((a) => a.name === f.name) ? added.filter((a) => a.name !== f.name) : [...added, f])} /> : <MealCard key={x.title + x.time} step={x} onMake={setMaking} eaten={x.meal ? ate.includes(x.meal.slot) : undefined} onEat={x.meal ? () => tick((x.meal as ScaledMeal).slot) : undefined} />)}
        </ol>
      </section>
      <section>
        <h2 className="mb-3 text-2xl">Anything else</h2>
        {added.length > 0 && <div className="mb-3"><Added list={added} onRemove={(i) => setFood(added.filter((_, j) => j !== i))} /></div>}
        <Button icon="plus" onClick={() => setAdding(true)}>Add food</Button>
      </section>
      {canteen && <GalleyLogger log={galleyLog} onChange={onGalley} />}
      <div className="space-y-2">
        {list.length > 0 && <Row title="Shopping list" text={`Week ${day.week}, everything for every meal and snack`} icon={<Icon name="food" className="h-6 w-6 text-amber" />} onClick={() => setShop(true)} />}
        {!canteen && (
          <More title="Change what I eat">
            <Choice<MenuChoice> label="Menu" value={profile.menu} options={[{ id: 'mixed', label: 'Everything' }, { id: 'no_fish', label: 'No fish' }, { id: 'no_red', label: 'No red meat' }]} onChange={(m) => patch({ menu: m })} />
          </More>
        )}
        <More title="Supplements (optional)">
          <ul className="space-y-4">
            {SUPPLEMENTS.map((s) => (
              <li key={s.id}>
                <p className="font-semibold">{s.name}, {s.dose}</p>
                <p className="text-sm text-dim">{s.when}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-dim">{SUPPLEMENT_SAFETY}</p>
        </More>
      </div>
      {making && <Recipe meal={making} onClose={() => setMaking(null)} />}
      {adding && <AddFood recent={recent} onAdd={(f) => setFood([...added, f])} onClose={() => setAdding(false)} />}
      {shop && (
        <Sheet title="Shopping list" onClose={() => setShop(false)}>
          <h2 className="display text-3xl">Week {day.week}</h2>
          <p className="mb-5 mt-2 text-dim">Everything for every meal and snack you make this week. Check your cupboard before you buy.</p>
          <div className="space-y-6">
            {AISLES.map((aisle) => {
              const lines = list.filter((i) => i.aisle === aisle);
              return lines.length > 0 && (
                <div key={aisle}>
                  <p className="font-semibold text-amber">{aisle}</p>
                  <ul className="divide-y divide-rail">
                    {lines.map((i) => (
                      <li key={i.id} className="flex justify-between gap-4 py-2"><span>{i.name}</span><span className="shrink-0 font-semibold">{i.amount}</span></li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </Sheet>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Canteen logger                                                      */
/* ------------------------------------------------------------------ */

function GalleyLogger({ log, onChange }: { log: Record<string, number>; onChange: (log: Record<string, number>) => void }) {
  const setCount = (id: string, n: number) => {
    const next = { ...log };
    if (n > 0) next[id] = n;
    else delete next[id];
    onChange(next);
  };

  return (
    <Panel title="What did you eat?">
      <div>
        <div>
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
                    <button type="button" aria-label={`Add ${f.name}`} onClick={() => setCount(f.id, n + 1)} className="grid h-11 w-11 place-items-center rounded bg-raised hover:bg-rail">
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
  const home = isHome(profile);
  const circuits = schedule.some((d) => d.kb != null && sessionWord(kbSession(d.kb)) === 'Kettlebells');
  const floors = schedule.some((d) => d.kb != null && sessionWord(kbSession(d.kb)) === 'Circuit');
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
          {circuits && 'KB marks a kettlebell session. '}{floors && 'C marks a circuit. '}Tap a day to open it.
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
                  aria-label={`Day ${d.day}, ${d.weekday} ${formatDate(d.iso)}, ${home ? '' : `${PLACE[d.type]}, `}${d.session ? WORKOUT_NAME[d.session] : d.travel ? 'travel' : 'rest'}${finished ? ', done' : ''}`}
                  className={`relative flex min-h-[56px] flex-col items-start justify-between rounded-sm p-1.5 text-left leading-none hover:brightness-125 sm:p-2.5 ${
                    d.session ? `text-carbon ${shift ? 'bg-amber' : 'bg-steel'}` : shift ? 'bg-amber/20 text-amber' : 'bg-raised text-steel'
                  } ${d.iso === today ? 'outline outline-2 outline-offset-2 outline-white' : ''}`}
                >
                  <span className="text-xs">{d.day}</span>
                  <span className="text-xs font-semibold leading-none sm:text-base">{d.session ? WORKOUT_WORD[d.session] : d.travel ? 'Travel' : 'Rest'}</span>
                  {d.kb != null && !finished && <span className="absolute right-0.5 top-0.5 rounded-sm bg-carbon px-0.5 text-[9px] font-bold leading-tight text-amber">{sessionWord(kbSession(d.kb)) === 'Circuit' ? 'C' : 'KB'}</span>}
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

function SettingsTab({ profile, patch, data, restore, onBooklet }: { profile: UserProfile; patch: Patch; data: AppData; restore: (d: AppData) => void; onBooklet: () => void }) {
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
    if (JSON.stringify(draft.swaps) !== JSON.stringify(profile.swaps)) notes.push('your exercise swaps changed');
    if (draft.kbPerWeek !== profile.kbPerWeek) notes.push(`kettlebell sessions ${profile.kbPerWeek} → ${draft.kbPerWeek} a week`);
    if (!home && (draft.rotation !== profile.rotation || draft.firstShift !== profile.firstShift)) notes.push('all 70 days rearranged around your rota');
    if ((['travelOut', 'travelBack', 'travelSession', 'travelAt', 'noCookFrom', 'noCookTo', 'travelDates'] as const).some((k) => JSON.stringify(draft[k]) !== JSON.stringify(profile[k]))) notes.push('travel days updated');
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
        <div className="mb-6"><KbCount profile={draft} patch={edit} /></div>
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
      {Object.keys(draft.swaps).length > 0 && (
        <More title="Swapped exercises">
          <ul className="divide-y divide-rail">
            {Object.entries(draft.swaps).map(([from, to]) => (
              <li key={from} className="flex items-center gap-3 py-2">
                <span className="flex-1">{from} → <span className="font-semibold">{to}</span></span>
                <Button label={`Undo ${from} swap`} onClick={() => edit({ swaps: Object.fromEntries(Object.entries(draft.swaps).filter(([k]) => k !== from)) })}>Undo</Button>
              </li>
            ))}
          </ul>
        </More>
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
  const openDay = schedule.find((d) => d.iso === (pickedDay ?? today)) ?? (today > schedule[69].iso ? schedule[69] : schedule[0]);
  const finished = today > schedule[69].iso;

  const done = useMemo(() => {
    const inPlan = new Set(schedule.map((d) => d.iso));
    return new Set(Object.keys(workouts).filter((iso) => inPlan.has(iso) && Object.entries(workouts[iso]).some(([k, l]) => k !== KB_LOG && !k.startsWith('own_') && hasSets(l))));
  }, [workouts, schedule]);

  // Another workout or gym chosen for one day only.
  const [choice, setChoice] = useState<{ iso: string; session?: SessionId; gym?: 'work' | 'home' } | null>(null);
  const [running, setRunning] = useState<'plan' | 'kb' | { own: string } | null>(null);
  const [kbPick, setKbPick] = useState<{ iso: string; kb: KbSession } | null>(null);
  const kitAt = (gym: 'work' | 'home') => (gym === 'work' ? profile.workEquipment : profile.homeEquipment);
  const movesOn = useMemo(() => (d: DayPlan): Movement[] => (d.session ? movementsFor(d.session, d.gym === 'work' ? profile.workEquipment : profile.homeEquipment, profile.jointFriendly, d.round, profile.swaps) : []), [profile]);

  const view = useMemo((): Day => {
    const day = openDay;
    const mine = choice?.iso === day.iso ? choice : null;
    // A different workout already logged on this day stays on show.
    const logged = (Object.entries(workouts[day.iso] ?? {}).find(([k, l]) => k !== KB_LOG && !k.startsWith('own_') && hasSets(l))?.[0] ?? null) as SessionId | null;
    const session = mine?.session ?? (day.session && hasSets(workouts[day.iso]?.[day.session]) ? day.session : logged ?? day.session);
    const gym = mine?.gym ?? day.gym;
    const log: SessionLog = (session && workouts[day.iso]?.[session]) || { done: false, sets: {} };
    const next: SessionId = day.session ?? schedule.find((d) => d.iso > day.iso && d.session)?.session ?? (isHome(profile) && profile.trainDays.length <= 3 ? 'full_body' : 'chest_biceps');
    const moves = movementsFor(session ?? next, gym === 'work' ? profile.workEquipment : profile.homeEquipment, profile.jointFriendly, day.round, { ...profile.swaps, ...log.swaps }).map((m) => ({ ...m, from: m.from ?? m.name }));
    const express = day.express && session === day.session;
    const canteen = day.type === 'shift' && profile.cateringMode === 'employer_catered';
    const kb = kbPick?.iso === day.iso ? kbPick.kb : day.kb != null ? kbSession(day.kb) : null;
    const menu = menuForDay(profile, targets, day);
    const ate = track.eaten[day.iso] ?? [];
    const served = galley[day.iso] ?? {};
    const eaten = addMacros([
      ...(canteen ? GALLEY_FOOD_DATABASE.filter((f) => served[f.id]).map((f) => ({ kcal: f.kcal * served[f.id], protein: f.protein * served[f.id], carbs: f.carbs * served[f.id], fat: f.fat * served[f.id] })) : menu.meals.filter((m) => !m.road && ate.includes(m.slot)).map((m) => m.macros)),
      ...(track.food[day.iso] ?? [])
    ]);
    return {
      day, session, gym, log, moves, express, canteen, kb, eaten, next,
      meals: menu.meals,
      isToday: day.iso === today,
      kbDone: Boolean(workouts[day.iso]?.[KB_LOG]?.done),
      food: day.type === 'leave' ? targets.home : targets.work,
      times: dayTimes(profile, { ...day, express }),
      steps: dailyPlan(profile, targets, { ...day, express }, menu, Boolean(session), canteen)
    };
  }, [openDay, choice, kbPick, workouts, profile, targets, track, galley, today]);
  const setLog = (key: LogKey, log: SessionLog) => setWorkouts((prev) => ({ ...prev, [openDay.iso]: { ...prev[openDay.iso], [key]: log } }));
  /** `to` null puts the plan's own exercise back. */
  const swap = (from: string, to: string | null, always: boolean) => {
    const without = (x: Record<string, string> = {}) => Object.fromEntries(Object.entries(x).filter(([k]) => k !== from));
    if (view.session && (view.log.swaps?.[from] || !always)) setLog(view.session, { ...view.log, swaps: { ...without(view.log.swaps), ...(to && !always ? { [from]: to } : {}) } });
    if (always) setProfile((p) => sanitiseProfile({ ...p, swaps: { ...without(p.swaps), ...(to ? { [from]: to } : {}) } }));
  };
  const won = useMemo(
    () =>
      medals({ profile, workouts, galley, photos, track }, today, (from, to) => schedule.filter((d) => d.iso >= from && d.iso <= to).reduce((n, d) => n + (d.session ? 1 : 0) + (d.kb != null ? 1 : 0), 0)).map((m) => (track.medals[m.id] ? { ...m, earned: true, on: m.on ?? track.medals[m.id] } : m)),
    [profile, workouts, galley, photos, track, today, schedule]
  );
  const [part, setPart] = useState<ProgressPart>('strength');
  const unseen = won.filter((m) => m.earned && !track.medals[m.id]);
  const seen = (list: Medal[]) => setTrack((t) => ({ ...t, medals: { ...t.medals, ...Object.fromEntries(list.map((m) => [m.id, m.on ?? today])) } }));
  // Someone who has already been logging for a while is not shown every old medal in turn.
  useEffect(() => {
    if (!running && unseen.length > 3) seen(unseen.slice(3));
  }, [unseen.length, running]); // eslint-disable-line react-hooks/exhaustive-deps
  const routine = running && typeof running === 'object' ? track.routines.find((r) => r.id === running.own) : undefined;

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
    if (!['train', 'food', 'day'].includes(next)) setPickedDay(null);
    window.scrollTo(0, 0);
  };

  // On a day with no workout, the next one in the plan opens.
  const startWorkout = () => {
    if (!view.session) setChoice({ ...(choice?.iso === openDay.iso ? choice : {}), iso: openDay.iso, session: view.next });
    setRunning('plan');
  };
  const strip = <DayStrip day={openDay} schedule={schedule} today={today} done={done} onDay={setPickedDay} />;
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
              <Emblem className="h-12 w-auto" />
            </button>
            <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 flex border-t border-white/10 bg-carbon pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:pb-0">
              {TABS.map((t) => {
                const active = tab === t.id || (['booklet', 'day'].includes(tab) && t.id === 'plan');
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      if (tab === t.id) setPickedDay(null);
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
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Back to today" aria-current={tab === 'day' && openDay.iso === today ? 'page' : undefined} onClick={() => { show('day'); setPickedDay(null); }} className={`flex min-h-[44px] items-center gap-2 rounded px-4 font-semibold ${tab === 'day' && openDay.iso === today ? 'bg-white text-carbon' : 'bg-raised hover:bg-rail'}`}>
                <Icon name="clock" /> Today
              </button>
              <button type="button" aria-current={tab === 'settings' ? 'page' : undefined} onClick={() => show('settings')} className={`flex min-h-[44px] items-center gap-2 rounded px-4 font-semibold ${tab === 'settings' ? 'bg-white text-carbon' : 'bg-raised hover:bg-rail'}`}>
                <Icon name="setup" /> Me
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-5 pt-6 sm:px-8">
          {saveFailed && (
            <p role="alert" className="mb-4 rounded border border-amber p-3">
              This browser is not saving your data. Turn off private browsing, or export a backup in Me before you close the app.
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
            <Dashboard
              profile={profile}
              schedule={schedule}
              logs={workouts}
              track={track}
              setTrack={setTrack}
              today={today}
              day={openDay}
              challenges={won.filter((m) => m.group === 'Monthly challenges' && m.id.startsWith(`m-${today.slice(0, 7)}`))}
              won={won.filter((m) => m.earned).sort((a, b) => (b.on ?? '').localeCompare(a.on ?? ''))}
              training={<TodayCard view={view} onStart={startWorkout} onKb={() => setRunning('kb')} onTrain={() => show('train')} />}
              food={
                <>
                  <button type="button" onClick={() => show('food')} className="card mb-3 block w-full p-5 text-left hover:bg-raised"><DayTotals eaten={view.eaten} target={view.food} small /></button>
                  <Row title="Your full day" text={`Every time from ${view.times.wake} to ${view.times.bed}`} icon={<Icon name="clock" className="h-6 w-6 text-amber" />} onClick={() => { show('day'); setPickedDay(openDay.iso); }} />
                </>
              }
              onPlan={() => show('plan')}
              onProgress={() => { setPart('strength'); show('progress'); }}
              onMedals={() => { setPart('medals'); show('progress'); }}
            />
          )}
          {tab === 'train' && (
            <TrainTab
              view={view}
              profile={profile}
              workouts={workouts}
              strip={strip}
              track={track}
              setTrack={setTrack}
              kit={kitAt(view.gym)}
              own={(r) => workouts[openDay.iso]?.[`own_${r.id}`]}
              onStart={startWorkout}
              onKb={() => setRunning('kb')}
              onPick={(session) => setChoice({ ...(choice?.iso === openDay.iso ? choice : {}), iso: openDay.iso, session })}
              onGym={(gym) => setChoice({ ...(choice?.iso === openDay.iso ? choice : {}), iso: openDay.iso, gym })}
              onTravel={(on) => {
                setChoice(null);
                setProfile((prev) => sanitiseProfile({ ...prev, travelDates: { ...prev.travelDates, [openDay.iso]: on } }));
              }}
              onTrip={(t) => setProfile((prev) => sanitiseProfile({ ...prev, trips: { ...prev.trips, [openDay.iso]: { ...prev.trips[openDay.iso], ...t } } }))}
              onSwap={swap}
              onRoutine={(id) => setRunning({ own: id })}
              onKbPick={(kb) => {
                setKbPick({ iso: openDay.iso, kb });
                setRunning('kb');
              }}
              onPlan={() => show('plan')}
            />
          )}
          {tab === 'food' && (
            <FoodTab view={view} profile={profile} patch={patch} strip={strip} list={shoppingList(profile, targets, schedule.filter((d) => d.week === openDay.week))} track={track} setTrack={setTrack} galleyLog={galley[openDay.iso] ?? {}} onGalley={(log) => setGalley((prev) => ({ ...prev, [openDay.iso]: log }))} />
          )}
          {tab === 'progress' && <ProgressTab part={part} setPart={setPart} medals={won} profile={profile} workouts={workouts} schedule={schedule} today={today} movesOn={movesOn} track={track} setTrack={setTrack} photos={photos} setPhotos={setPhotos} onWeight={(weightKg) => patch({ weightKg })} />}
          {tab === 'plan' && (
            <PlanTab
              profile={profile}
              patch={patch}
              schedule={schedule}
              today={today}
              done={done}
              onBooklet={() => show('booklet')}
              onOpen={(iso) => {
                show('day');
                setPickedDay(iso);
              }}
            />
          )}
          {tab === 'day' && (
            <DayTab
              view={view}
              profile={profile}
              ate={track.eaten[openDay.iso] ?? []}
              onEat={(slot) => setTrack((t) => { const a = t.eaten[openDay.iso] ?? []; return { ...t, eaten: { ...t.eaten, [openDay.iso]: a.includes(slot) ? a.filter((x) => x !== slot) : [...a, slot] } }; })}
              onStart={startWorkout}
              onKb={() => setRunning('kb')}
              onFood={() => show('food')}
              onTrain={() => show('train')}
              onPlan={() => show('plan')}
              onDay={(n) => { setPickedDay(schedule[n - 1].iso); window.scrollTo(0, 0); }}
            />
          )}
          {tab === 'settings' && <SettingsTab profile={profile} patch={patch} data={{ profile, workouts, galley, photos, track }} restore={restore} onBooklet={() => show('booklet')} />}
          {tab === 'booklet' && <BookletTab book={book} setVolume={setVolume} setDated={setDated} onBack={() => show('plan')} />}
        </main>
      </div>

      {running === 'plan' && view.session && (
        <Workout title={WORKOUT_NAME[view.session]} iso={openDay.iso} moves={view.moves} log={view.log} logs={workouts} kit={kitAt(view.gym)} notes={track.notes} canKeep onNote={(n, t) => setTrack((p) => ({ ...p, notes: { ...p.notes, [n]: t } }))} onSwap={swap} onLog={(l) => setLog(view.session as SessionId, l)} onClose={() => setRunning(null)} />
      )}
      {routine && (
        <Workout
          title={routine.name}
          iso={openDay.iso}
          moves={routineMoves(routine).map((m) => ({ ...m, from: m.name }))}
          log={workouts[openDay.iso]?.[`own_${routine.id}`] ?? { done: false, sets: {} }}
          logs={workouts}
          kit={kitAt(view.gym)}
          notes={track.notes}
          canKeep={false}
          onNote={(n, t) => setTrack((p) => ({ ...p, notes: { ...p.notes, [n]: t } }))}
          onSwap={(from, to) => to && setTrack((p) => ({ ...p, routines: p.routines.map((r) => (r.id === routine.id ? { ...r, moves: r.moves.map((m) => (m.name === from ? { ...m, name: to } : m)) } : r)) }))}
          onLog={(l) => setLog(`own_${routine.id}`, { ...l, name: routine.name })}
          onClose={() => setRunning(null)}
        />
      )}
      {!running && unseen.length > 0 && <NewMedals list={unseen} onSeen={(id) => seen(unseen.filter((m) => m.id === id))} />}
      {running === 'kb' && view.kb && <KbRunner log={workouts[openDay.iso]?.[KB_LOG]} last={Object.keys(workouts).sort().reverse().flatMap((d) => Object.values(workouts[d][KB_LOG]?.sets ?? {}).flat().map((x) => x.kg)).find(Boolean) ?? ''} session={view.kb} early={openDay.week <= 4} done={view.kbDone && kbPick?.iso !== openDay.iso} onDone={(sets) => setLog(KB_LOG, { done: true, sets, name: view.kb?.name })} onClose={() => setRunning(null)} />}

      {tab === 'booklet' && <PrintableBooklet {...book} />}
    </>
  );
}
