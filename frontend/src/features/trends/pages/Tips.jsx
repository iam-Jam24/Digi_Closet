import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, Check, Droplets, MapPin, Moon, Plus, RotateCcw, Sun, SunMedium, Thermometer, X,
} from 'lucide-react';
import useReveal from '../../../hooks/useReveal';
import { MEALS, MEAL_FILTERS, ROUTINES, TIPS, TIP_CATEGORIES } from '../content/tips';
import { placeBySlug } from '../content/locations';
import { useConditions, useStoredState } from '../data/hooks';
import { Chips, DataNote, PlaceSelect, Skeleton, SourceList } from '../components/ui';

const today = () => new Date().toISOString().slice(0, 10);

/** Which `when` tags apply right now, from live conditions. */
function activeConditions(c) {
  if (!c) return [];
  const tags = [];
  if (c.uvMax >= 6) tags.push('uv');
  if (c.humidity >= 70) tags.push('humid');
  if (c.humidity < 40) tags.push('dry');
  if (c.temperature <= 10) tags.push('cold');
  if (c.temperature >= 30 || c.high >= 32) tags.push('hot');
  return tags;
}

// ---------------------------------------------------------------------------
// Gauge: an arc that fills to the reading when it scrolls into view.
// ---------------------------------------------------------------------------
function Gauge({ icon: Icon, label, value, display, max, min = 0, active, onClick, hint }) {
  const [shown, setShown] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const share = value == null ? 0 : Math.max(0, Math.min(1, (value - min) / (max - min)));
  const R = 52;
  const C = Math.PI * R; // half circle
  return (
    <button type="button" ref={ref} className={`tp-gauge ${active ? 'is-on' : ''}`} onClick={onClick} aria-pressed={active}>
      <svg viewBox="0 0 128 76" aria-hidden="true">
        <path d="M12 68 A52 52 0 0 1 116 68" className="tp-gauge__track" />
        <path
          d="M12 68 A52 52 0 0 1 116 68"
          className="tp-gauge__fill"
          style={{ strokeDasharray: C, strokeDashoffset: shown ? C * (1 - share) : C }}
        />
      </svg>
      <span className="tp-gauge__value">{display}</span>
      <span className="tp-gauge__label"><Icon size={14} strokeWidth={1.4} /> {label}</span>
      <span className="tp-gauge__hint">{hint}</span>
    </button>
  );
}

const GAUGE_TEXT = {
  uv: (c) => (c.uvMax >= 8 ? 'Very high UV. Sunscreen, reapplication, shade between late morning and mid-afternoon.'
    : c.uvMax >= 6 ? 'High UV. Sunscreen and a hat if you are out for long.'
      : c.uvMax >= 3 ? 'Moderate UV. Daily sunscreen is enough for most people.'
        : 'Low UV today. Sunscreen still helps if you are outdoors a lot.'),
  humid: (c) => (c.humidity >= 70 ? 'Humid air. Lighter textures for skin, anti-frizz care for hair.'
    : c.humidity < 40 ? 'Dry air. Richer moisturiser, lip balm and barrier care.'
      : 'Comfortable humidity. Your usual routine works.'),
  temp: (c) => (c.temperature >= 30 ? 'Hot. Hydrate, choose breathable fabrics and move in cooler hours.'
    : c.temperature <= 10 ? 'Cold. Protect hands and lips; shorter, warm (not hot) showers.'
      : 'Mild temperatures. A good day for outdoor movement.'),
};
const GAUGE_TAGS = { uv: ['uv'], humid: ['humid', 'dry'], temp: ['hot', 'cold'] };

// ---------------------------------------------------------------------------
// Tip reader: numbered list + detail panel with tabs.
// ---------------------------------------------------------------------------
const TABS = [
  { key: 'how', label: 'How' },
  { key: 'why', label: 'Why it helps' },
  { key: 'suits', label: 'Who it suits' },
  { key: 'limits', label: 'Limits' },
  { key: 'sources', label: 'Sources' },
];

function TipReader({ tips, active, openId, setOpenId, routine, toggleRoutine }) {
  const idx = Math.max(0, tips.findIndex((x) => x.t.id === openId));
  const { t, hit } = tips[idx] || tips[0];
  const [tabState, setTabState] = useState({ id: t.id, tab: 'how' });
  const tab = tabState.id === t.id ? tabState.tab : 'how';
  const setTab = (next) => setTabState({ id: t.id, tab: next });

  const go = (d) => setOpenId(tips[(idx + d + tips.length) % tips.length].t.id);
  const onKey = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };
  const slot = t.routine || 'morning';
  const inRoutine = routine.morning.includes(t.id) || routine.night.includes(t.id);

  const body = {
    how: <p className="tp-reader__lead">{t.how}</p>,
    why: <p>{t.why}</p>,
    suits: <p>{t.suits}</p>,
    limits: <p>{t.limits || 'No specific limits noted.'}</p>,
    sources: t.sources.length ? <SourceList sources={t.sources} title="Sources" reviewed="2 Dec 2026" /> : <p className="tt-fineprint">General technique guidance; no single authoritative source.</p>,
  };

  return (
    <div className="tp-reader" onKeyDown={onKey}>
      <ol className="tp-reader__list" role="tablist" aria-label="Tips" aria-orientation="vertical">
        {tips.map(({ t: tip, hit: h }, i) => (
          <li key={tip.id}>
            <button
              type="button"
              role="tab"
              aria-selected={tip.id === t.id}
              className={`tp-reader__item ${tip.id === t.id ? 'is-on' : ''}`}
              onClick={() => setOpenId(tip.id)}
            >
              <span className="tp-reader__n">{String(i + 1).padStart(2, '0')}</span>
              <span className="tp-reader__name">{tip.title}</span>
              {h && <span className="tp-reader__dot" title="Suits today's weather" />}
            </button>
          </li>
        ))}
      </ol>

      <article className="tp-reader__panel" key={t.id} aria-live="polite">
        <div className="tp-reader__top">
          <span className="tp-reader__big">{String(idx + 1).padStart(2, '0')}</span>
          <div className="tp-reader__badges">
            {hit && <span className="tp-badge tp-badge--today">For today{active.length ? ` · ${active.join(', ')}` : ''}</span>}
            {t.routine && <span className="tp-badge">{t.routine === 'night' ? <Moon size={11} /> : <SunMedium size={11} />} {t.routine}</span>}
          </div>
        </div>
        <h3 className="tp-reader__title">{t.title}</h3>

        <div className="tp-tabs" role="tablist" aria-label="Tip details">
          {TABS.map((x) => (
            <button key={x.key} type="button" role="tab" aria-selected={tab === x.key} className={tab === x.key ? 'is-on' : ''} onClick={() => setTab(x.key)}>
              {x.label}
            </button>
          ))}
        </div>
        <div className="tp-tabs__body" key={tab}>{body[tab]}</div>

        <div className="tp-reader__foot">
          <button type="button" className={`tp-add ${inRoutine ? 'is-on' : ''}`} onClick={() => toggleRoutine(t.id, slot)}>
            {inRoutine ? <><Check size={14} /> In my {routine.morning.includes(t.id) ? 'morning' : 'night'} routine</> : <><Plus size={14} /> Add to my {slot} routine</>}
          </button>
          <div className="tp-reader__nav">
            <button type="button" onClick={() => go(-1)} aria-label="Previous tip"><ArrowLeft size={16} /></button>
            <span>{idx + 1} / {tips.length}</span>
            <button type="button" onClick={() => go(1)} aria-label="Next tip"><ArrowRight size={16} /></button>
          </div>
        </div>
      </article>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Workout player: one step at a time, moved on manually.
// ---------------------------------------------------------------------------
function WorkoutPlayer({ routine }) {
  const [step, setStep] = useState(0);
  const done = step >= routine.steps.length;
  const pct = Math.min(1, step / routine.steps.length);
  return (
    <div className="tp-player" key={routine.id}>
      <div className="tp-player__media">
        <img src={routine.image} alt="" />
        <svg className="tp-player__ring" viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" className="tp-player__track" />
          <circle cx="60" cy="60" r="52" className="tp-player__fill" style={{ strokeDasharray: 327, strokeDashoffset: 327 * (1 - pct) }} />
        </svg>
        <span className="tp-player__count">{done ? <Check size={30} /> : `${step + 1}/${routine.steps.length}`}</span>
      </div>
      <div className="tp-player__body">
        <p className="tt-label">{routine.level} · {routine.minutes} min · {routine.setting.join(', ')}</p>
        <h3>{routine.name}</h3>
        <div className="tp-player__step" key={step} aria-live="polite">
          {done ? <p className="tp-player__done">Session complete. {routine.note}</p> : <p>{routine.steps[step]}</p>}
        </div>
        <ol className="tp-player__dots" aria-hidden="true">
          {routine.steps.map((s, i) => <li key={s} className={i < step ? 'is-done' : i === step ? 'is-on' : ''} />)}
        </ol>
        <div className="tp-player__nav">
          <button type="button" className="tt-btn tt-btn--outline" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}><ArrowLeft size={14} /> Back</button>
          {done
            ? <button type="button" className="tt-btn tt-btn--cream" onClick={() => setStep(0)}><RotateCcw size={14} /> Again</button>
            : <button type="button" className="tt-btn tt-btn--cream" onClick={() => setStep((s) => s + 1)}>{step === routine.steps.length - 1 ? 'Finish' : 'Next step'} <ArrowRight size={14} /></button>}
        </div>
        <SourceList sources={routine.sources} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
export default function Tips() {
  const ref = useRef(null);
  useReveal(ref);
  const heroRef = useRef(null);
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || 'skin';
  const setCategory = (c, scroll = false) => {
    setParams((p) => { p.set('category', c); return p; }, { replace: true });
    if (scroll) document.getElementById('tp-explore')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const [placeSlug, setPlaceSlug] = useStoredState('tt:tips-place', 'bengaluru');
  const place = placeBySlug(placeSlug) || placeBySlug('bengaluru');
  const geo = place.kind === 'country' ? place.cities[0] : place;
  const conditions = useConditions(geo);
  const c = conditions.data;
  const active = activeConditions(c);
  const [gauge, setGauge] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [mealFilters, setMealFilters] = useStoredState('tt:meal-filters', []);
  const [flipped, setFlipped] = useState(null);
  const [level, setLevel] = useState('all');
  const [setting, setSetting] = useState('all');
  const [routineId, setRoutineId] = useState(ROUTINES[0].id);

  // My routine (saved in this browser); ticks reset each day.
  const [routine, setRoutine] = useStoredState('tt:my-routine', { morning: [], night: [] });
  const [done, setDone] = useStoredState('tt:routine-done', { date: today(), ids: [] });
  const doneIds = done.date === today() ? done.ids : [];
  const toggleRoutine = (id, slot) => setRoutine((r) => {
    const inAny = r.morning.includes(id) || r.night.includes(id);
    if (inAny) return { morning: r.morning.filter((x) => x !== id), night: r.night.filter((x) => x !== id) };
    return { ...r, [slot]: [...r[slot], id] };
  });
  const toggleDone = (id) => setDone({ date: today(), ids: doneIds.includes(id) ? doneIds.filter((x) => x !== id) : [...doneIds, id] });
  const routineTotal = routine.morning.length + routine.night.length;
  const routineDone = [...routine.morning, ...routine.night].filter((id) => doneIds.includes(id)).length;

  // Pointer parallax on the hero photos (manual, follows the pointer).
  const onHeroMove = (e) => {
    const el = heroRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    el.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };

  const cat = TIP_CATEGORIES.find((k) => k.slug === category) || TIP_CATEGORIES[1];
  // Tips in this category; ones that suit today's weather come first.
  const tips = TIPS
    .filter((t) => t.category === cat.slug)
    .map((t) => ({ t, hit: (t.when || []).some((w) => active.includes(w)) }))
    .sort((x, y) => Number(y.hit) - Number(x.hit));
  // The open tip, or the first one in this category.
  const openTipId = tips.some((x) => x.t.id === openId) ? openId : tips[0]?.t.id;

  const gaugeTips = gauge ? TIPS.filter((t) => (t.when || []).some((w) => GAUGE_TAGS[gauge].includes(w))).slice(0, 4) : [];
  const meals = MEALS[place.country] || MEALS[place.slug];
  const mealItems = (meals?.items || []).filter((m) => mealFilters.every((f) => m.tags.includes(f)));
  const routines = ROUTINES.filter((r) => (level === 'all' || r.level === level) && (setting === 'all' || r.setting.includes(setting)));
  const currentRoutine = routines.find((r) => r.id === routineId) || routines[0];
  const tipById = (id) => TIPS.find((t) => t.id === id);

  return (
    <div className="tp" ref={ref}>
      {/* ---------------- Hero ---------------- */}
      <header className="tp-hero" ref={heroRef} onPointerMove={onHeroMove}>
        <div className="tp-hero__text">
          <p className="tt-label">Trends &amp; Tips · Care</p>
          <h1 className="tp-hero__title"><span>THE</span><span>CARE</span><span className="tp-hero__outline">EDIT</span></h1>
          <p className="tp-hero__lede">Skin, hair, makeup, body, health and movement, plus <b>local food suggestions for where you live</b>. Evidence-informed, and tuned to today&rsquo;s weather.</p>
          <div className="tp-hero__place">
            <MapPin size={16} strokeWidth={1.3} />
            <PlaceSelect value={placeSlug} onChange={setPlaceSlug} label="Tips for" />
          </div>
        </div>
        <div className="tp-hero__stage" aria-hidden="true">
          <div className="tp-hero__arch"><img src="/images/trends/tips-hero.jpg" alt="" /></div>
          <div className="tp-hero__inset"><img src="/images/trends/tips-serum.jpg" alt="" /></div>
          <div className="tp-hero__glass">
            {c ? (
              <>
                <span className="tp-hero__glass-place">{geo.name} · now</span>
                <span className="tp-hero__glass-temp">{Math.round(c.temperature)}°</span>
                <span className="tp-hero__glass-row"><Sun size={12} /> UV {Math.round(c.uvMax ?? 0)} <Droplets size={12} /> {Math.round(c.humidity)}%</span>
              </>
            ) : <span className="tp-hero__glass-place">{conditions.loading ? `Reading ${geo.name}…` : 'Weather unavailable'}</span>}
          </div>
        </div>
      </header>

      {/* ---------------- Today: gauges ---------------- */}
      <section className="tp-today reveal">
        <div className="tp-today__head">
          <p className="tt-label">01 · Today</p>
          <h2 className="tp-h2">Care for today, <em>in {geo.name}.</em></h2>
          <p className="tt-fineprint">
            {c ? `Live from Open-Meteo · ${new Date(c.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}. Tap a reading to see what it means for you.` : 'Live conditions decide which tips come first.'}
          </p>
        </div>
        {conditions.loading ? <Skeleton height={190} /> : c ? (
          <>
            <div className="tp-gauges">
              <Gauge icon={Sun} label="UV index" value={c.uvMax} display={Math.round(c.uvMax ?? 0)} max={11} active={gauge === 'uv'} onClick={() => setGauge(gauge === 'uv' ? null : 'uv')} hint={active.includes('uv') ? 'High today' : 'Today\'s max'} />
              <Gauge icon={Droplets} label="Humidity" value={c.humidity} display={`${Math.round(c.humidity)}%`} max={100} active={gauge === 'humid'} onClick={() => setGauge(gauge === 'humid' ? null : 'humid')} hint={active.includes('humid') ? 'Humid' : active.includes('dry') ? 'Dry air' : 'Comfortable'} />
              <Gauge icon={Thermometer} label="Temperature" value={c.temperature} display={`${Math.round(c.temperature)}°`} min={-10} max={45} active={gauge === 'temp'} onClick={() => setGauge(gauge === 'temp' ? null : 'temp')} hint={`Feels ${Math.round(c.feelsLike)}°`} />
            </div>
            {gauge && (
              <div className="tp-gauge-detail" key={gauge}>
                <p className="tp-gauge-detail__text">{GAUGE_TEXT[gauge](c)}</p>
                <div className="tp-gauge-detail__tips">
                  {gaugeTips.map((t) => (
                    <button key={t.id} type="button" onClick={() => { setCategory(t.category, true); setOpenId(t.id); }}>
                      <span className="tt-label">{TIP_CATEGORIES.find((k) => k.slug === t.category)?.label}</span>
                      {t.title} <ArrowRight size={14} />
                    </button>
                  ))}
                </div>
                <button type="button" className="tp-gauge-detail__close" onClick={() => setGauge(null)} aria-label="Close"><X size={16} /></button>
              </div>
            )}
          </>
        ) : <p className="tt-empty">Weather is unavailable, so tips are shown without today&rsquo;s conditions.</p>}
      </section>

      {/* ---------------- Eat local: food for your location ---------------- */}
      {meals && (
        <section className="tp-local reveal" key={place.country}>
          <div className="tp-local__visual">
            <img src={(meals.items.find((m) => m.image) || {}).image || '/images/trends/tips-spices.jpg'} alt="" />
            <span className="tp-local__stamp">
              <MapPin size={14} strokeWidth={1.4} />
              <b>{place.kind === 'city' ? place.name : place.countryName}</b>
              <small>{meals.items.length} local ideas</small>
            </span>
            {(meals.items.find((m) => m.image) || {}).credit && <span className="tt-credit">Photo: {meals.items.find((m) => m.image).credit}</span>}
          </div>
          <div className="tp-local__body">
            <p className="tt-label">Location-aware · Eat local</p>
            <h2 className="tp-local__title">Eat like you live<br /><em>in {place.kind === 'city' ? place.name : place.countryName}.</em></h2>
            <p className="tp-local__lede">{meals.intro}</p>
            <Chips multi label="Diet" options={MEAL_FILTERS.slice(0, 5)} value={mealFilters} onChange={setMealFilters} />
            <ol className="tp-local__list">
              {mealItems.slice(0, 4).map((m, i) => (
                <li key={m.name} style={{ '--i': i }}>
                  <span className="tp-local__n">{String(i + 1).padStart(2, '0')}</span>
                  <span className="tp-local__meal"><b>{m.name}</b><small>{m.note}</small></span>
                </li>
              ))}
              {!mealItems.length && <li className="tt-empty">No ideas match those filters here. Remove one to see more.</li>}
            </ol>
            <div className="tp-local__foot">
              <button type="button" className="tt-btn tt-btn--cream" onClick={() => setCategory('food', true)}>
                All {meals.items.length} ideas for {place.countryName} <ArrowRight size={14} />
              </button>
              <a className="tt-link" href={meals.guide.url} target="_blank" rel="noreferrer">Based on: {meals.guide.title}</a>
            </div>
            <p className="tt-fineprint">Change the location above and the suggestions change with it: local staples, budget options and restaurant picks.</p>
          </div>
        </section>
      )}

      {/* ---------------- Category strips ---------------- */}
      <section className="tp-strips-wrap reveal" aria-label="Care categories">
        <div className="tp-strips__head">
          <p className="tt-label">02 · Explore</p>
          <h2 className="tp-h2">Seven kinds of <em>care.</em></h2>
        </div>
        <div className="tp-strips" role="tablist">
          {TIP_CATEGORIES.map((k, i) => (
            <button
              key={k.slug}
              type="button"
              role="tab"
              aria-selected={k.slug === cat.slug}
              className={`tp-strip ${k.slug === cat.slug ? 'is-on' : ''}`}
              onClick={() => setCategory(k.slug)}
            >
              <img src={k.image} alt="" loading="lazy" />
              <span className="tp-strip__n">{String(i + 1).padStart(2, '0')}</span>
              <span className="tp-strip__word">{k.word}</span>
              <span className="tp-strip__info">
                <b>{k.label}</b>
                <span>{k.line}</span>
                <small>
                  {k.slug === 'food' ? `${meals?.items.length || 0} meal ideas · ${place.countryName}` : k.slug === 'fitness' ? `${ROUTINES.length} routines` : `${TIPS.filter((t) => t.category === k.slug).length} tips`}
                </small>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* ---------------- Explorer ---------------- */}
      <section id="tp-explore" className="tp-explore">
        <header className="tp-explore__head" key={cat.slug}>
          <span className="tp-explore__word" aria-hidden="true">{cat.word}</span>
          <div>
            <p className="tt-label">{cat.label}</p>
            <h2 className="tp-h2">{cat.line}</h2>
          </div>
        </header>

        {cat.slug === 'food' ? (
          meals ? (
            <div className="tp-food">
              <p className="tp-lede">{meals.intro}</p>
              <Chips multi label="Food filters" options={MEAL_FILTERS} value={mealFilters} onChange={setMealFilters} />
              {mealItems.length ? (
                <div className="tp-meals">
                  {mealItems.map((m, i) => (
                    <button
                      key={m.name}
                      type="button"
                      className={`tp-meal ${flipped === m.name ? 'is-flipped' : ''}`}
                      style={{ '--i': i }}
                      onClick={() => setFlipped(flipped === m.name ? null : m.name)}
                      aria-pressed={flipped === m.name}
                    >
                      <span className="tp-meal__inner">
                        <span className="tp-meal__front">
                          {m.image ? <img src={m.image} alt={m.name} loading="lazy" /> : <span className="tp-meal__mono">{m.name.split(' ')[0]}</span>}
                          <span className="tp-meal__name">{m.name}</span>
                          <span className="tp-meal__flip">Tap for why</span>
                        </span>
                        <span className="tp-meal__back">
                          <span className="tp-meal__name">{m.name}</span>
                          <span className="tp-meal__note">{m.note}</span>
                          <span className="tp-meal__tags">{m.tags.map((t) => <i key={t}>{MEAL_FILTERS.find((f) => f.value === t)?.label}</i>)}</span>
                          {m.credit && <small>Photo: {m.credit}</small>}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              ) : <p className="tt-empty">No ideas match all of those filters for {place.countryName}. Remove one to see more.</p>}
              <DataNote>Ideas reflect common foods and the national guidance cited, not everyone&rsquo;s diet. For medical diets, allergies or pregnancy, speak to a doctor or dietitian.</DataNote>
              <SourceList sources={[meals.guide, { title: 'Healthy diet fact sheet', publisher: 'World Health Organization', url: 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet' }]} reviewed="2 Dec 2026" />
            </div>
          ) : <p className="tt-empty">Meal ideas for this place are not available yet.</p>
        ) : cat.slug === 'fitness' ? (
          <div className="tp-fit">
            <div className="tp-fit__filters">
              <Chips label="Level" options={[{ value: 'all', label: 'All levels' }, { value: 'beginner', label: 'Beginner' }, { value: 'intermediate', label: 'Intermediate' }]} value={level} onChange={setLevel} />
              <Chips label="Setting" options={[{ value: 'all', label: 'Anywhere' }, { value: 'home', label: 'Home' }, { value: 'outdoors', label: 'Outdoors' }, { value: 'gym', label: 'Gym' }, { value: 'studio', label: 'Studio' }]} value={setting} onChange={setSetting} />
            </div>
            {c && (active.includes('hot') || active.includes('uv')) && <p className="tp-alert">Hot or high-UV in {geo.name} today: move outdoor sessions to early morning or evening, or pick a home routine.</p>}
            {routines.length ? (
              <div className="tp-fit__grid">
                <ul className="tp-fit__list">
                  {routines.map((r) => (
                    <li key={r.id}>
                      <button type="button" className={currentRoutine?.id === r.id ? 'is-on' : ''} onClick={() => setRoutineId(r.id)}>
                        <span className="tp-fit__name">{r.name}</span>
                        <span className="tp-fit__meta">{r.minutes} min · {r.level}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {currentRoutine && <WorkoutPlayer key={currentRoutine.id} routine={currentRoutine} />}
              </div>
            ) : <p className="tt-empty">No routine matches both filters.</p>}
            <DataNote>General guidance for healthy adults. Start gradually and stop if you feel pain or dizziness; check with a doctor if you have a health condition. Nothing here aims at rapid weight loss.</DataNote>
          </div>
        ) : (
          <>
            <TipReader tips={tips} active={active} openId={openTipId} setOpenId={setOpenId} routine={routine} toggleRoutine={toggleRoutine} />
            <DataNote>General information, not medical advice. See a doctor or dermatologist for persistent or worrying symptoms.</DataNote>
          </>
        )}
      </section>

      {/* ---------------- My routine ---------------- */}
      <section className="tp-mine reveal">
        <div className="tp-mine__head">
          <div>
            <p className="tt-label">03 · My routine</p>
            <h2 className="tp-h2">Your day, <em>step by step.</em></h2>
            <p className="tt-fineprint">Add tips with &ldquo;Add to my routine&rdquo;. Ticks reset every day; your routine is saved in this browser.</p>
          </div>
          {routineTotal > 0 && (
            <div className="tp-mine__progress" style={{ '--p': routineDone / routineTotal }}>
              <span>{routineDone}/{routineTotal}</span>
              <small>done today</small>
            </div>
          )}
        </div>
        <div className="tp-mine__cols">
          {[['morning', 'Morning', SunMedium], ['night', 'Night', Moon]].map(([slot, title, Icon]) => (
            <div key={slot} className="tp-mine__col">
              <h3><Icon size={18} strokeWidth={1.3} /> {title}</h3>
              {routine[slot].length ? (
                <ul>
                  {routine[slot].map((id) => {
                    const t = tipById(id);
                    if (!t) return null;
                    const isDone = doneIds.includes(id);
                    return (
                      <li key={id} className={isDone ? 'is-done' : ''}>
                        <button type="button" className="tp-mine__check" onClick={() => toggleDone(id)} aria-pressed={isDone} aria-label={`Mark "${t.title}" done`}>
                          {isDone && <Check size={14} />}
                        </button>
                        <button type="button" className="tp-mine__name" onClick={() => { setCategory(t.category, true); setOpenId(t.id); }}>{t.title}</button>
                        <button type="button" className="tp-mine__remove" onClick={() => toggleRoutine(id)} aria-label={`Remove "${t.title}"`}><X size={14} /></button>
                      </li>
                    );
                  })}
                </ul>
              ) : <p className="tt-empty">Nothing yet. Open a tip and add it.</p>}
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- Tiles ---------------- */}
      <section className="tp-tiles reveal">
        {[
          { word: 'MORNING', line: 'Cleanse, protect, go', image: '/images/trends/tips-towel.jpg', go: 'skin' },
          { word: 'NOURISH', line: `Plates for ${place.countryName}`, image: '/images/trends/tips-bowl.jpg', go: 'food' },
          { word: 'NIGHT', line: 'Repair and rest', image: '/images/trends/tips-bath.jpg', go: 'health' },
        ].map((tile) => (
          <button key={tile.word} type="button" className="tp-tile" onClick={() => setCategory(tile.go, true)}>
            <img src={tile.image} alt="" loading="lazy" />
            <span className="tp-tile__word">{tile.word}</span>
            <span className="tp-tile__line">{tile.line} <ArrowRight size={14} /></span>
          </button>
        ))}
      </section>
    </div>
  );
}
