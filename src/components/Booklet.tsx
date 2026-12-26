import type { ReactNode } from 'react';
import chickenPhoto from '../assets/chicken.jpg';
import handPhoto from '../assets/hand.jpg';
import heroTall from '../assets/hero-tall.jpg';
import prepPhoto from '../assets/prep.jpg';
import { Wordmark } from './Logo';
import { FormFigure } from './Art';
import { KB_SESSIONS, kbById, kbSession } from '../data/kettlebells';
import type { KbSession } from '../data/kettlebells';
import type { EquipmentItem } from '../data/equipmentMap';
import { HEALTH_NOTE, SUPPLEMENTS, SUPPLEMENT_SAFETY } from '../data/menus';
import type { Aisle } from '../data/menus';
import {
  EQUIPMENT_OPTIONS, GALLEY_PLATE, SESSION_CODE, SESSION_SHORT, dayTimes, formatDate, impose, isHome,
  menuForDay, menuForWeek, movementsFor, planLabel, portionText, scaleMenu, shoppingList, templateFor
} from '../lib/engine';
import type { DayPlan, Macros, SheetSide, Targets, UserProfile } from '../lib/engine';

export type Volume = 1 | 2;

export interface BookletProps {
  profile: UserProfile;
  targets: Targets;
  schedule: DayPlan[];
  volume: Volume;
  /** Print real dates, or leave a blank line to write them in. */
  dated: boolean;
  /** Print the owner's name and details. Off for the ready-made downloads. */
  personal?: boolean;
  /** Extra words for the cover of a ready-made download, such as "no gym needed". */
  coverNote?: string;
}

const GOAL_TEXT: Record<UserProfile['goal'], string> = {
  recomp: 'Lose fat and build muscle',
  fat_loss: 'Lose fat faster',
  lean_bulk: 'Build muscle'
};

/** Plans with kettlebell sessions get four extra pages, one per routine. */
const hasKb = (schedule: DayPlan[]): boolean => schedule.some((d) => d.kb != null);
export const pagesIn = (schedule: DayPlan[]): number => (hasKb(schedule) ? 48 : 44);
export const sidesOf = (schedule: DayPlan[]): SheetSide[] => impose(pagesIn(schedule));
/** The routines each volume uses, in page order from page 43. */
const KB_PAGES: Record<Volume, string[]> = { 1: ['foundation', 'a', 'b', 'c'], 2: ['flow1', 'flow2', 'flow3', 'tips'] };
const kbPage = (id: string, v: Volume): number => 43 + KB_PAGES[v].indexOf(id);

const weeksFor = (v: Volume): number[] => (v === 1 ? [1, 2, 3, 4, 5] : [6, 7, 8, 9, 10]);

function Page({ n, label, children }: { n: number; label: string; children: ReactNode }) {
  return (
    <section className="a5">
      {children}
      <div className="folio">
        <span>{label}</span>
        <span>{n}</span>
      </div>
    </section>
  );
}

function Cover({ profile, volume, schedule, dated, personal, coverNote }: BookletProps) {
  const weeks = weeksFor(volume);
  const days = schedule.filter((d) => weeks.includes(d.week));
  return (
    <section className="a5 cover front">
      <div>
        <img src={heroTall} alt="" className="coverart" />
        <div>
          <Wordmark stacked />
          <p style={{ fontSize: '12pt', marginTop: '4mm' }}>Training and food logbook, {planLabel(profile)}{coverNote ? `, ${coverNote}` : ''}</p>
          <h3 style={{ fontSize: '18pt', color: '#EFA21C', marginTop: '3mm' }}>
            Volume {volume}: weeks {weeks[0]} to {weeks[4]}
          </h3>
          <p style={{ fontSize: '9pt', marginTop: '1mm' }}>
            {dated ? `${formatDate(days[0].iso, true)} to ${formatDate(days[34].iso, true)}` : 'Start on any Monday.'}
          </p>
        </div>
        <p className="nameline">{personal && profile.name ? <strong style={{ fontSize: '13pt' }}>{profile.name}</strong> : 'Name'}</p>
      </div>
    </section>
  );
}

function TargetsPage({ profile, targets, personal }: BookletProps) {
  const home = isHome(profile);
  return (
    <Page n={2} label="Your targets">
      <div className="photohead">
        <img src={handPhoto} alt="" style={{ objectPosition: '50% 72%' }} />
        <div>
          <h2>Your numbers</h2>
        </div>
      </div>
      {personal && (
        <p>
          Worked out for {profile.weightKg} kg, {profile.heightCm} cm, age {profile.age}. Goal: {GOAL_TEXT[profile.goal].toLowerCase()}.
        </p>
      )}
      <div className="rows">
        {(
          (home
            ? [['Every day', targets.home]]
            : [
                ['Shift days', targets.work],
                ['Leave days', targets.home]
              ]) as [string, Macros][]
        ).map(([name, m]) => (
          <div key={name}>
            <h3>{name}</h3>
            <p style={{ font: "800 22pt/1.1 Montserrat, sans-serif", letterSpacing: '-0.03em' }}>{m.kcal.toLocaleString('en-GB')} kcal</p>
            <p>{`${m.protein} g protein, ${m.carbs} g carbs, ${m.fat} g fat`}</p>
          </div>
        ))}
      </div>
      <div className="rows">
        <div className="box">
          <p>
            {home
              ? `Aim for ${profile.homeSteps.toLocaleString('en-GB')} steps a day. Your calories are worked out for that.`
              : targets.extraSteps > 0
              ? `Add about ${targets.extraSteps.toLocaleString('en-GB')} steps on shift days. Two short walks, before and after shift, will do it.`
              : `Your ${profile.workSteps.toLocaleString('en-GB')} shift steps cover your cardio. Put your effort into lifting and sleep.`}
          </p>
        </div>
        <div className="box">
          <p>
            {profile.jointFriendly
              ? 'Joint protection is on: supported machines, neutral grips and slow lowering come first.'
              : 'Joint protection is off. Turn it on in the app if your knees, elbows or back flare up.'}
          </p>
        </div>
      </div>
      <div>
        <h3>How to use this book</h3>
        <p style={{ marginTop: '1mm' }}>
          There is a page for all 35 days. Write the weight and reps in each white box, for example 60 × 10. When every set reaches the top
          of the rep range, add 2.5 to 5 kg next time. Grey boxes are not needed that day.
        </p>
      </div>
      <div>
        <h3>Supplements</h3>
        <table style={{ marginTop: '1mm' }}>
          <colgroup>
            <col style={{ width: '40mm' }} />
            <col style={{ width: '40mm' }} />
            <col />
          </colgroup>
          <tbody>
            {SUPPLEMENTS.map((s) => (
              <tr key={s.id}>
                <td>
                  <strong>{s.name}</strong>
                </td>
                <td>{s.dose}</td>
                <td>{s.when}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p style={{ marginTop: '1mm' }}>{SUPPLEMENT_SAFETY}</p>
      </div>
      <div>
        <h3>Equipment in this plan</h3>
        <div className="rows" style={{ marginTop: '1mm' }}>
          {(
            (home
              ? [['Where you train', profile.homeEquipment]]
              : [
                  ['On rotation', profile.workEquipment],
                  ['On leave', profile.homeEquipment]
                ]) as [string, EquipmentItem[]][]
          ).map(([name, kit]) => (
            <div key={name}>
              <p>{name}</p>
              <p><strong>{EQUIPMENT_OPTIONS.filter((e) => kit.includes(e.id)).map((e) => e.label).join(', ')}</strong></p>
            </div>
          ))}
        </div>
      </div>
      <p style={{ marginTop: 'auto', marginBottom: '2mm', color: '#3A3835' }}>{HEALTH_NOTE}</p>
    </Page>
  );
}

const AISLES: Aisle[] = ['Protein', 'Carbs', 'Fruit and veg', 'Dairy and extras'];

function WeekPage({ profile, targets, week, days, n }: { profile: UserProfile; targets: Targets; week: number; days: DayPlan[]; n: number }) {
  const list = shoppingList(profile, targets, days);
  const home = isHome(profile);
  const galley = !home && profile.cateringMode === 'employer_catered';
  const workouts = days.filter((d) => d.session).length;
  const circuits = days.filter((d) => d.kb != null).length;
  const shiftDays = days.filter((d) => d.type === 'shift').length;
  const menu = scaleMenu(menuForWeek(profile.menu, week), targets.work);
  return (
    <Page n={n} label={`Week ${week} plan`}>
      <div className="photohead">
        <img src={galley ? prepPhoto : chickenPhoto} alt="" style={{ objectPosition: galley ? '50% 45%' : '50% 62%' }} />
        <div className="shade" />
        <div>
          <h2>Week {week}</h2>
          <p>
            {home ? '' : `${shiftDays} shift ${shiftDays === 1 ? 'day' : 'days'}, ${7 - shiftDays} leave ${7 - shiftDays === 1 ? 'day' : 'days'}, `}
            {workouts} {workouts === 1 ? 'workout' : 'workouts'}
            {circuits > 0 ? `, ${circuits} kettlebell ${circuits === 1 ? 'session' : 'sessions'}` : ''}
          </p>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            {days.map((d) => (
              <th key={d.day}>{d.weekday.slice(0, 3)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {days.map((d) => (
              <td key={d.day} style={{ height: '12mm', verticalAlign: 'top', background: d.session ? '#FBE3B4' : '#fff' }}>
                <strong>{d.session ? SESSION_CODE[d.session] : 'Rest'}</strong>
                <br />
                {home ? '' : d.type === 'leave' ? 'Leave' : 'Shift'}
                {d.express ? ', express' : ''}
                {d.kb != null ? `${home ? '' : ', '}KB` : ''}
              </td>
            ))}
          </tr>
        </tbody>
      </table>

      {galley && shiftDays > 0 && (
        <div className="box">
          <h3>Kit bag for the shift block</h3>
          <div>
            <p>
              Whey ({Math.ceil((shiftDays * 45) / 10) * 10} g covers this week), creatine ({shiftDays * 5} g), vitamin D3, omega-3, magnesium, a shaker,
              and bands if the gym is basic. Check your site or vessel rules on bringing powders.
            </p>
          </div>
        </div>
      )}

      {list.length > 0 ? (
        <div>
          <h3>{galley ? 'Shopping for your leave days' : `Shopping list (${menu.name.toLowerCase()})`}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5mm 5mm', marginTop: '1mm' }}>
            {AISLES.map((aisle) => {
              const items = list.filter((i) => i.aisle === aisle);
              if (!items.length) return null;
              return (
                <div key={aisle}>
                  <p style={{ fontWeight: 700, borderBottom: '0.35mm solid #EFA21C' }}>{aisle}</p>
                  {items.map((i) => (
                    <div key={i.food} style={{ display: 'flex', gap: '1.5mm', alignItems: 'center', padding: '0.55mm 0' }}>
                      <span className="tick" />
                      <span style={{ flex: 1 }}>{i.name}</span>
                      <strong>{i.amount}</strong>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="box">
          <h3>No shopping this week</h3>
          <p>All seven days are on shift with meals provided.</p>
        </div>
      )}

      {galley ? (
        <div>
          <h3>Building a plate in the mess hall</h3>
          <p style={{ marginTop: '1mm' }}>
            Protein first, then half a plate of veg, then one scoop of carbs. Ask for sauce on the side. Creamy and fried dishes can carry 20 g or
            more of hidden fat, so have them once and balance the next meal.
          </p>
        </div>
      ) : (
        <div className="box">
          <h3>45-minute batch prep</h3>
          <p>
            <strong>0 min</strong> Oven to 200°C. Start the rice or pasta. <strong>5 min</strong> Season the meat, then bake it or brown the mince.{' '}
            <strong>15 min</strong> Potatoes into the oven or air fryer. <strong>30 min</strong> Steam the veg. Check that chicken and mince are cooked
            through with no pink. <strong>40 min</strong> Portion into containers and label them.
          </p>
          <p style={{ marginTop: '1mm' }}>
            Cool and chill within 1 to 2 hours. Eat chilled rice within 24 hours and other meals within 2 days. Freeze the rest on prep day, defrost in
            the fridge, and reheat once until steaming hot.
          </p>
        </div>
      )}
      <div className="ruled">Notes for the week</div>
      <div style={{ height: '1mm' }} />
    </Page>
  );
}

function DayPage({ profile, targets, day, dated, n }: { profile: UserProfile; targets: Targets; day: DayPlan; dated: boolean; n: number }) {
  const t = dayTimes(profile, { type: day.type, express: day.express, kb: day.kb });
  const home = isHome(profile);
  const target = day.type === 'shift' ? targets.work : targets.home;
  const galley = day.type === 'shift' && profile.cateringMode === 'employer_catered';
  const menu = menuForDay(profile, targets, day);
  const moves = day.session
    ? movementsFor(day.session, day.gym === 'work' ? profile.workEquipment : profile.homeEquipment, profile.jointFriendly, day.round)
    : [];
  const meals = galley
    ? GALLEY_PLATE.map((g) => ({ slot: g.slot, text: `${g.text}. Aim for ${Math.round(target.protein * g.share)} g protein.` }))
    : menu.meals.map((m) => ({ slot: m.slot, text: m.items.map((i) => portionText(i.food, i.amount)).join(', ') }));

  return (
    <Page n={n} label={`Day ${day.day} of 70`}>
      <div className="dayhead">
        <div className="num">{day.day}</div>
        <div className="what">
          <h3 style={{ fontSize: '15pt' }}>{day.session ? `${SESSION_SHORT[day.session]}${day.express ? ' (express)' : ''}` : home ? (day.kb != null ? 'Kettlebells' : 'Rest day') : day.type === 'leave' ? 'Leave: recovery' : 'Shift: lifting rest day'}</h3>
          <p style={{ marginTop: '0.6mm' }}>
            {day.weekday}, week {day.week}{home ? '' : `. ${day.type === 'shift' ? 'Shift' : 'Leave'} day ${day.blockDay}`}
          </p>
        </div>
        <div className="what" style={{ flex: 'none', textAlign: 'right' }}>
          <p>Date</p>
          <p style={{ fontSize: '9pt', fontWeight: 600, marginTop: '1mm' }}>{dated ? formatDate(day.iso, true) : '____ /____ /______'}</p>
        </div>
      </div>

      {day.kb != null && t.kb && (
        <p style={{ margin: '0 0 1.2mm', padding: '0.8mm 1.6mm', border: '0.3mm solid #EFA21C', fontSize: '7pt', lineHeight: 1.25 }}>
          <strong>{t.kb} kettlebells</strong>: {kbSession(day.kb).short}. {kbSession(day.kb).minutes} min. <strong>See page {kbPage(kbSession(day.kb).id, day.week <= 5 ? 1 : 2)}.</strong> Bell ______ kg. Rounds ____{' '}
          <span className="tick" style={{ width: '2.4mm', height: '2.4mm', verticalAlign: '-0.3mm' }} />
        </p>
      )}
      {day.session ? (
        <div>
          <div style={{ marginBottom: '1.8mm' }}>
            <p>
              {templateFor(day.session).focus}. {home ? 'About' : `${day.gym === 'work' ? 'Site gym' : 'Home gym'}, about`} {t.gym}.{' '}
              {day.express ? 'Early 45-minute session before your last shift: pair the exercises and keep rests to 45 seconds.' : 'Lower each rep for 2 to 3 seconds.'}
            </p>
          </div>
          <table>
            <colgroup>
              <col style={{ width: '13mm' }} />
              <col />
              <col style={{ width: '16.5mm' }} />
              <col style={{ width: '16.5mm' }} />
              <col style={{ width: '16.5mm' }} />
              <col style={{ width: '16.5mm' }} />
            </colgroup>
            <thead>
              <tr>
                <th colSpan={2}>Exercise (write kg × reps)</th>
                {[1, 2, 3, 4].map((s) => (
                  <th key={s}>Set {s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {moves.map((m) => (
                <tr key={m.name} style={{ height: day.kb != null ? (moves.length > 4 ? '7.5mm' : '9.4mm') : moves.length > 5 ? '8mm' : moves.length > 4 ? '9.6mm' : '11.2mm' }}>
                  <td style={{ padding: '0.5mm' }}>
                    <FormFigure movement={m.name} className={moves.length > 5 ? 'pw9' : day.kb != null || moves.length > 4 ? 'pw11' : 'pw12'} />
                  </td>
                  <td>
                    <strong>{m.name}</strong>
                    <br />
                    {m.setsReps}, rest {day.express ? '45 sec' : m.rest}
                    {m.sets > 4 ? ' (sets 5–10 in Notes)' : ''}
                  </td>
                  {[1, 2, 3, 4].map((s) => (
                    <td key={s} className={s <= m.sets ? 'fill' : 'unused'} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="box">
          <div>
            <h3>10-minute mobility</h3>
            {['Cat-cow and child’s pose, 2 min', 'Hip flexor stretch, 1 min each side', 'Hamstring stretch, 1 min each side', 'Doorway chest stretch, 2 min', 'Slow walk or easy breathing, 2 min'].map(
              (line) => (
                <div key={line} style={{ display: 'flex', gap: '2mm', alignItems: 'center', padding: '0.6mm 0' }}>
                  <span className="tick" />
                  {line}
                </div>
              )
            )}
          </div>
        </div>
      )}

      <table>
        <colgroup>
          <col style={{ width: '17mm' }} />
          <col />
          <col style={{ width: '46mm' }} />
          <col style={{ width: '8mm' }} />
        </colgroup>
        <thead>
          <tr>
            <th>Meal</th>
            <th>{target.kcal.toLocaleString('en-GB')} kcal, {target.protein} g protein</th>
            <th>What I actually ate</th>
            <th>Done</th>
          </tr>
        </thead>
        <tbody>
          {meals.map((m) => (
            <tr key={m.slot} style={{ height: '9mm' }}>
              <td>
                <strong>{t[m.slot]}</strong>
                <br />
                {m.slot}
              </td>
              <td>{m.text}</td>
              <td className="fill" />
              <td style={{ textAlign: 'center' }}>
                <span className="tick" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '2mm' }}>
        {['Creatine 5 g', 'Vitamin D3 10 µg', 'Omega-3 (optional)', ...(day.session ? ['Caffeine before training (optional)'] : [])].map((s) => (
          <span key={s} style={{ display: 'flex', gap: '1.3mm', alignItems: 'center' }}>
            <span className="tick" />
            {s}
          </span>
        ))}
      </div>
      <div className="rows">
        {['Steps', 'Sleep (hours)', 'Water (litres)', 'Bodyweight (kg)'].map((s) => (
          <div key={s} className="writein">
            {s}
          </div>
        ))}
      </div>
      <div className="ruled">Notes</div>
      <div style={{ height: '1mm' }} />
    </Page>
  );
}

/** One kettlebell routine: how to run it, and each move with a picture. */
function KbPage({ session, n }: { session: KbSession; n: number }) {
  return (
    <Page n={n} label="Kettlebell routines">
      <div className="dayhead">
        <div className="what">
          <h2 style={{ fontSize: '16pt' }}>{session.name}</h2>
          <p style={{ marginTop: '0.8mm' }}>
            {session.focus}. {session.minutes} minutes.
          </p>
        </div>
      </div>
      <div>
        <h3>How it works</h3>
        {session.how.map((x, i) => (
          <p key={x} style={{ marginTop: '0.8mm' }}>
            <strong>{i + 1}.</strong> {x}
          </p>
        ))}
        <p style={{ marginTop: '0.8mm' }}>
          <strong>Warm up for 5 minutes:</strong> {session.warmup.join(', ').toLowerCase()}.
        </p>
      </div>
      <table>
        <colgroup>
          <col style={{ width: '21mm' }} />
          <col />
          <col style={{ width: '19mm' }} />
        </colgroup>
        <thead>
          <tr>
            <th colSpan={2}>{session.flow ? 'Order, without putting the bell down' : 'Exercise'}</th>
            <th>Reps</th>
          </tr>
        </thead>
        <tbody>
          {session.items.map((x, i) => (
            <tr key={x.move} style={{ height: session.items.length > 5 ? '16mm' : '18mm' }}>
              <td style={{ padding: '0.5mm' }}>
                <FormFigure movement={x.move} className="pw20" />
              </td>
              <td>
                <strong style={{ fontSize: '9pt' }}>
                  {i + 1}. {x.move.replace('Kettlebell ', '')}
                </strong>
                <br />
                {x.cue}
                {x.or ? ` Easier: ${x.or.replace('Kettlebell ', '').toLowerCase()}.` : ''}
              </td>
              <td>
                <strong>{session.group === 'Foundation' ? `3 × ${x.reps}` : x.reps}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="box">
        <p>
          <strong>Your bell:</strong> {session.bell}
          {session.note ? ` ${session.note}` : ''}
        </p>
      </div>
      <div className="ruled">Notes</div>
      <div style={{ height: '1mm' }} />
    </Page>
  );
}

const WARMUPS: [string, string][] = [
  ['Bodyweight Squat', 'Arms out in front. Sit between your heels and stand tall.'],
  ['Hip Hinge', 'Arms crossed. Push your hips back with a flat back.'],
  ['Hip Circles', 'Hands on hips. Slow, wide circles both ways.'],
  ['Arm Swings', 'Across your chest, then open wide.'],
  ['Upper-Back Rotation', 'Arms crossed. Turn from your ribs, hips still.'],
  ['Inchworm', 'Fold down, walk your hands out to a push-up, walk back.']
];

function KbTipsPage({ n }: { n: number }) {
  return (
    <Page n={n} label="Kettlebell routines">
      <div className="dayhead">
        <div className="what">
          <h2 style={{ fontSize: '16pt' }}>Warm-ups and tips</h2>
          <p style={{ marginTop: '0.8mm' }}>5 minutes before every kettlebell session.</p>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2mm 4mm' }}>
        {WARMUPS.map(([name, text]) => (
          <div key={name} style={{ display: 'flex', gap: '2mm', alignItems: 'center' }}>
            <FormFigure movement={name} className="pw20" />
            <p style={{ flex: 1 }}>
              <strong>{name}</strong>
              <br />
              {text}
            </p>
          </div>
        ))}
      </div>
      <div className="box">
        <h3>Choosing your weight</h3>
        <p style={{ marginTop: '1mm' }}>
          Pick the bell for the hardest move in the flow, usually the press or the snatch, even if the swings and squats feel light. You should be able to press it 8 to 10 times.
        </p>
      </div>
      <div className="box">
        <h3>Getting stronger</h3>
        <p style={{ marginTop: '1mm' }}>
          Reach the top of the rep range on every set with crisp form. Then add a round, or go up a bell. Change one thing at a time.
        </p>
      </div>
      <div className="box">
        <h3>Grip</h3>
        <p style={{ marginTop: '1mm' }}>Dry your hands or use chalk between rounds. Put the bell down before your grip goes, not after.</p>
      </div>
      <div className="box">
        <h3>Stop if</h3>
        <p style={{ marginTop: '1mm' }}>
          Your back rounds, you cannot lock your arm out, or anything hurts. Keep people and pets clear, and never swing or snatch over someone.
        </p>
      </div>
      <p>
        <strong>All the routines:</strong> {KB_SESSIONS.filter((x) => x.group !== 'Timed').map((x) => x.name).join('; ')}. Every move has a video in the Away Gains app.
      </p>
      <div className="ruled">Bells I have used, and for what</div>
      <div style={{ height: '1mm' }} />
    </Page>
  );
}

function ScorecardPage({ volume, n }: { volume: Volume; n: number }) {
  const weeks = weeksFor(volume);
  const rows = ['Bodyweight (kg)', 'Waist at navel (cm)', 'Chest (cm)', 'Hips (cm)', 'Upper arm (cm)', 'Thigh (cm)', 'Average sleep (hours)', 'Sessions completed'];
  const lifts = ['Main leg lift', 'Hip thrust or hinge', 'Chest press', 'Row', 'Pulldown or pull-up', 'Shoulder press'];
  const grid = (title: string, names: string[]) => (
    <div>
      <h3>{title}</h3>
      <table style={{ marginTop: '1mm' }}>
        <colgroup>
          <col style={{ width: '40mm' }} />
        </colgroup>
        <thead>
          <tr>
            <th>Measure on Monday morning</th>
            {weeks.map((w) => (
              <th key={w}>Week {w}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {names.map((r) => (
            <tr key={r} style={{ height: '8mm' }}>
              <td>{r}</td>
              {weeks.map((w) => (
                <td key={w} className="fill" />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return (
    <Page n={n} label="Progress scorecard">
      <h2>Progress scorecard</h2>
      {grid('Body', rows)}
      {grid('Best set of the week, kg × reps', lifts)}
      <div className="ruled">What worked, and what to change in the next block</div>
      <div style={{ height: '1mm' }} />
    </Page>
  );
}

function BackCover({ schedule, volume, profile }: BookletProps) {
  const home = isHome(profile);
  const weeks = weeksFor(volume);
  return (
    <section className="a5 cover">
      <div>
        <div>
          <h2 style={{ fontSize: '26pt' }}>Your five weeks at a glance</h2>
          <p style={{ marginTop: '2mm' }}>Cross off each day as you finish it.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '1.5mm', marginTop: '5mm' }}>
            {schedule
              .filter((d) => weeks.includes(d.week))
              .map((d) => (
                <div
                  key={d.day}
                  style={{
                    height: '14mm',
                    padding: '1mm 1.5mm',
                    borderRadius: '0.6mm',
                    background: d.session ? '#fff' : 'transparent',
                    color: d.session ? '#080808' : '#fff',
                    border: `0.4mm solid ${d.type === 'shift' || home ? '#EFA21C' : '#8A857D'}`
                  }}
                >
                  {d.day}
                  <br />
                  <strong>{d.session ? SESSION_CODE[d.session] : 'Rest'}</strong>
                </div>
              ))}
          </div>
          <p style={{ marginTop: '3mm' }}>
            White boxes are workouts.{home ? '' : ' Amber border: at work. Grey border: at home.'} Delts is shoulders and triceps. Built for {home ? 'training' : 'a'}{' '}
            {planLabel(profile)}.
          </p>
        </div>
        <p>{HEALTH_NOTE}</p>
      </div>
    </section>
  );
}

/**
 * The pages of one volume: cover, targets, five weeks of (1 plan page + 7 day pages), four kettlebell
 * pages if the plan has kettlebell sessions, scorecard, back cover. That is 11 or 12 double-sided A4 sheets.
 */
export function BookletPage({ n, ...props }: BookletProps & { n: number }) {
  if (n === 1) return <Cover {...props} />;
  if (n === 2) return <TargetsPage {...props} />;
  const last = pagesIn(props.schedule);
  if (n === last - 1) return <ScorecardPage volume={props.volume} n={n} />;
  if (n === last) return <BackCover {...props} />;
  if (n > 42) {
    const id = KB_PAGES[props.volume][n - 43];
    return id === 'tips' ? <KbTipsPage n={n} /> : <KbPage session={kbById(id)} n={n} />;
  }

  const index = n - 3;
  const week = weeksFor(props.volume)[Math.floor(index / 8)];
  const days = props.schedule.filter((d) => d.week === week);
  const slot = index % 8;
  return slot === 0 ? (
    <WeekPage profile={props.profile} targets={props.targets} week={week} days={days} n={n} />
  ) : (
    <DayPage profile={props.profile} targets={props.targets} day={days[slot - 1]} dated={props.dated} n={n} />
  );
}

export function BookletSheet({ side, preview = false, ...props }: BookletProps & { side: SheetSide; preview?: boolean }) {
  return (
    <div className={preview ? 'sheet preview' : 'sheet'}>
      <BookletPage n={side.left} {...props} />
      <BookletPage n={side.right} {...props} />
    </div>
  );
}

/** Hidden on screen; this is all the printer sees. */
export function PrintableBooklet(props: BookletProps) {
  return (
    <div className="print-only">
      {sidesOf(props.schedule).map((side) => (
        <BookletSheet key={`${side.sheet}-${side.side}`} side={side} {...props} />
      ))}
    </div>
  );
}
