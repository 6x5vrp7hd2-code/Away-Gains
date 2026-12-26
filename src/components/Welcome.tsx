import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import backPhoto from '../assets/back.jpg';
import chickenPhoto from '../assets/chicken.jpg';
import handPhoto from '../assets/hand.jpg';
import heroTall from '../assets/hero-tall.jpg';
import heroWide from '../assets/hero-wide.jpg';
import workerPhoto from '../assets/worker.jpg';
import { BookletPage } from './Booklet';
import { LogoMark, Wordmark } from './Logo';
import { HEALTH_NOTE } from '../data/menus';
import { ROTATIONS, ROTATION_KEYS, buildSchedule, calcTargets, makeDefaultProfile } from '../lib/engine';
import type { RotationType, UserProfile } from '../lib/engine';

/** The front page. The rota preview and the logbook cover are drawn by the app itself. */
export function Welcome({ onStart, importer, ready }: { onStart: () => void; importer: ReactNode; ready: boolean }) {
  const [rotation, setRotation] = useState<RotationType | 'home'>('11/3');
  const home = rotation === 'home';
  const base = useMemo(makeDefaultProfile, []);
  const profile = useMemo<UserProfile>(() => (rotation === 'home' ? { ...base, planType: 'home' } : { ...base, rotation }), [base, rotation]);
  const schedule = useMemo(() => buildSchedule(profile), [profile]);
  const targets = useMemo(() => calcTargets(profile), [profile]);
  const { on, off } = ROTATIONS[profile.rotation];
  const sessions = schedule.filter((d) => d.session).length;

  const start = (
    <button type="button" onClick={onStart} className="min-h-[58px] w-full rounded bg-amber px-10 text-lg font-bold text-carbon hover:bg-white sm:w-auto">
      {ready ? 'Open my plan' : 'Build my plan'}
    </button>
  );

  return (
    <div className="bg-carbon text-white">
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden">
        <picture>
          <source media="(min-width: 768px)" srcSet={heroWide} />
          <img src={heroTall} alt="A black dumbbell with Away Gains moulded into the end in amber" className="absolute -left-[14%] bottom-14 -z-10 w-[128%] max-w-none md:inset-0 md:h-full md:w-full md:object-cover" />
        </picture>
        <div className="absolute inset-x-0 bottom-0 -z-10 h-56 bg-gradient-to-t from-carbon via-carbon/80 to-transparent md:hidden" />
        <header className="mx-auto flex w-full max-w-6xl items-center gap-3 px-5 py-6 sm:px-8">
          <LogoMark className="h-9" />
          <Wordmark className="h-[15px]" />
        </header>
        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pb-7 pt-5 sm:px-8 md:justify-center md:pb-24 md:pt-0">
          <h1 className="display text-[clamp(2.2rem,11.2vw,3.1rem)] sm:text-6xl lg:text-[4.7rem]">
            <span className="block">Home or away.</span> <span className="block">Get stronger.</span>
          </h1>
          <p className="mt-5 max-w-sm text-lg text-white/80 lg:text-xl">A 70-day training and meal plan, built around your rota or your week at home.</p>
          <div className="mt-auto md:mt-9">{start}</div>
        </div>
      </section>

      <section className="md:grid md:grid-cols-2">
        <img src={workerPhoto} alt="A worker in a hard hat cutting steel at night, sparks flying" loading="lazy" className="aspect-[4/5] w-full object-cover object-[50%_40%] md:aspect-auto md:h-full md:min-h-[640px]" />
        <div className="flex flex-col justify-center px-5 py-16 sm:px-8 lg:px-20">
          <h2 className="display text-4xl lg:text-6xl">Your week changes. Your plan should too.</h2>
          <p className="mt-6 max-w-md text-lg text-dim">
            On nights, away for work or at home every evening. A full gym or one pair of dumbbells. Tell Away Gains how you live and it works out what to
            lift and what to eat, every day.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-32">
        <h2 className="display text-4xl lg:text-6xl">See your first six weeks.</h2>
        <div role="group" aria-label="Try a rota" className="mt-8 flex flex-wrap gap-x-7 gap-y-2 border-b border-rail">
          {[...ROTATION_KEYS, 'home' as const].map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={r === rotation}
              onClick={() => setRotation(r)}
              className={`-mb-px min-h-[48px] border-b-2 text-xl font-semibold ${r === rotation ? 'border-amber text-white' : 'border-transparent text-dim hover:text-white'}`}
            >
              {r === 'home' ? 'At home' : r}
            </button>
          ))}
        </div>
        <div className="mt-8 grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1" role="img" aria-label={home ? 'First six weeks of a four-day home plan' : `First six weeks of a ${rotation} rota`}>
          {schedule.slice(0, 42).map((d) => (
            <span key={d.day} className={`h-12 sm:h-16 ${d.session ? (d.type === 'shift' || home ? 'bg-amber' : 'bg-steel') : d.type === 'shift' ? 'bg-amber/20' : 'bg-raised'}`} />
          ))}
        </div>
        <p className="mt-5 max-w-xl text-dim">
          {home ? (
            <>
              Not working away? Pick your own days. Four a week gives you <span className="text-white">{sessions} workouts in 70 days</span>, in a gym or with what you have at home.
            </>
          ) : (
            <>
              {on} days on and {off} off gives you <span className="text-white">{sessions} workouts in 70 days</span>. Solid blocks are workouts. Amber is at work, grey is at home.
            </>
          )}
        </p>
      </section>

      <section className="grid md:grid-cols-2">
        {[
          { photo: backPhoto, alt: 'A muscular back lit from one side', at: 'object-[50%_70%]', title: 'Train', text: 'Every set, rep and rest written out for the kit you have. Easy on knees, elbows and backs.' },
          { photo: chickenPhoto, alt: 'Roast chicken breast sliced on black slate', at: 'object-[48%_60%]', title: 'Eat', text: 'A different dinner every night of the week, with recipes, macros and a full shopping list. In a canteen? Tap what you were served.' }
        ].map((f) => (
          <div key={f.title} className="relative isolate flex min-h-[560px] flex-col justify-end overflow-hidden px-5 pb-10 sm:px-8 lg:min-h-[680px] lg:px-14">
            <img src={f.photo} alt={f.alt} loading="lazy" className={`absolute inset-0 -z-10 h-full w-full object-cover ${f.at}`} />
            <div className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-carbon via-carbon/75 to-transparent" />
            <h2 className="display text-5xl lg:text-7xl">{f.title}</h2>
            <p className="mt-3 max-w-sm text-lg">{f.text}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-20 sm:px-8 md:grid-cols-2 lg:py-32">
        <div>
          <h2 className="display text-4xl lg:text-6xl">70 days of progress, in your own handwriting.</h2>
          <p className="mt-6 max-w-md text-lg text-dim">Your whole plan in a pocket logbook. Workouts, meals with macros, recipes and weekly shopping lists, with space to write down every set. Print it, fold it, fill it in.</p>
        </div>
        <div className="mx-auto h-[475px] w-[336px] overflow-hidden shadow-[0_30px_80px_rgba(239,162,28,0.16)]">
          <div style={{ transform: 'scale(0.5988)', transformOrigin: 'top left', width: '148.5mm' }}>
            <BookletPage n={1} profile={profile} targets={targets} schedule={schedule} volume={1} dated={false} />
          </div>
        </div>
      </section>

      <section className="relative isolate overflow-hidden">
        <img src={handPhoto} alt="A hand reaching for a dumbbell in hard light" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_75%] md:left-auto md:w-1/2 md:object-[50%_60%]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-carbon via-carbon/40 to-carbon md:bg-gradient-to-r md:via-carbon md:to-transparent" />
        <div className="mx-auto flex min-h-[620px] max-w-6xl flex-col px-5 py-16 sm:px-8 md:justify-center">
          <h2 className="display max-w-[12ch] text-5xl lg:text-7xl">Pick it up from here.</h2>
          <p className="mt-5 max-w-sm text-lg text-white/80">{ready ? 'Your plan is ready for you.' : 'Three questions and your plan is ready.'}</p>
          <div className="mt-auto md:mt-9">{start}</div>
        </div>
      </section>
      <footer className="border-t border-rail">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-2">
          <div>
            <Wordmark className="h-[15px]" />
            <p className="mt-5 max-w-md text-sm text-dim">{HEALTH_NOTE}</p>
          </div>
          <div className="md:justify-self-end">
            <p className="mb-3 text-sm text-dim">Used Away Gains before?</p>
            {importer}
          </div>
        </div>
      </footer>
    </div>
  );
}
