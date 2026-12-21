import { rawClass } from "./loot";
import { Assay } from "./Assay";
import { Atlas, Rail, Showcase } from "./Collection";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Pickaxe,
  Volume2,
  VolumeX,
  CircleHelp,
  Backpack,
  ArrowUp,
  ArrowDown,
  Wind,
  Mountain,
  Lightbulb,
  Hammer,
  Gem,
  X,
  Coins,
  Layers,
} from "lucide-react";
import {
  block,
  descend,
  plans,
  liftPrice,
  safeSlots,
  gear,
  home,
  minerals,
  ascent,
  capacity,
  pocket,
  atRisk,
  freeRescue,
  airCapacity,
  packEffects,
  swap,
  inscription,
  price,
  upgrade,
  effects,
  strike,
} from "./game";
import { platform, rescuePack } from "./platform";
import { draw } from "./art";
import "./style.css";

let audio: AudioContext | undefined;
function tap(sound: boolean, broken = false, ping = false) {
  navigator.vibrate?.(broken ? [18, 35, 14] : 12);
  if (!sound || !window.AudioContext) return;
  const a = (audio ??= new AudioContext());
  void a.resume();
  for (const f of [110, broken ? 490 : 870, 1530, ...(ping ? [1220] : [])]) {
    const o = a.createOscillator(),
      v = a.createGain(),
      t = a.currentTime;
    o.type = f === 110 ? "triangle" : "sine";
    o.frequency.setValueAtTime(f, t);
    if (f !== 1220)
      o.frequency.exponentialRampToValueAtTime(f * 0.62, t + 0.12);
    v.gain.setValueAtTime(f === 110 ? 0.23 : 0.042, t);
    v.gain.exponentialRampToValueAtTime(
      0.0001,
      t + (f === 1220 ? 0.8 : broken ? 0.36 : 0.14),
    );
    o.connect(v).connect(a.destination);
    o.start();
    o.stop(t + 0.85);
  }
}
function pulse(sound: boolean) {
  navigator.vibrate?.([38, 65, 30]);
  if (!sound || !audio) return;
  const a = audio;
  for (const delay of [0.12, 0.38]) {
    const o = a.createOscillator(),
      v = a.createGain(),
      t = a.currentTime + delay;
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(51, t + 0.25);
    v.gain.setValueAtTime(0.19, t);
    v.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(v).connect(a.destination);
    o.start(t);
    o.stop(t + 0.26);
  }
}
function chime(sound: boolean, step: number, tier: number) {
  navigator.vibrate?.(step === 3 ? [30, 45, 45] : step * 12);
  if (!sound || !window.AudioContext) return;
  const a = (audio ??= new AudioContext());
  void a.resume();
  const notes =
    step < 3
      ? [165 * step]
      : [
          [220, 330],
          [294, 440, 587],
          [330, 494, 659, 784],
          [392, 494, 587, 784, 988],
        ][tier];
  notes.forEach((f, i) => {
    const o = a.createOscillator(),
      v = a.createGain(),
      t = a.currentTime + 0.095 * i;
    o.frequency.value = f;
    o.type = i ? "sine" : "triangle";
    v.gain.setValueAtTime(0.045 * step, t);
    v.gain.exponentialRampToValueAtTime(0.0001, t + 0.3 * step);
    o.connect(v).connect(a.destination);
    o.start(t);
    o.stop(t + 1);
  });
}
function meter(air: boolean, n: number, capacity: number) {
  return (
    <div className={n <= 30 ? "low" : air ? "air" : "roof"}>
      <div className="row">
        {air ? <Wind /> : <Mountain />}
        {air ? "Кислород" : "Прочность свода"}
        <b>{n}%</b>
      </div>
      <div className="track">
        <div style={{ width: Math.min(100, (n * 100) / capacity) + "%" }} />
      </div>
    </div>
  );
}
function App() {
  const [g, set] = useState(platform.load),
    [sound, mute] = useState(true),
    [modal, show] = useState(""),
    [saved, status] = useState(true);
  const pick = useRef<SVGSVGElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    status(platform.save(g));
    if (canvas.current) draw(canvas.current, g);
  }, [g]);
  const mine = g.mode !== "home",
    s = g.bag[0],
    full = g.bag.length >= capacity(g);
  const close = () => show("");
  const [busy, wait] = useState(false),
    [failed, fail] = useState(false);
  const cost = ascent(g);
  const free = freeRescue(g);
  async function savePack() {
    wait(true);
    fail(false);
    try {
      const next = await rescuePack(g);
      if (next !== g) set(next);
      else fail(true);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  const hint =
    g.air <= cost
      ? "На подъём не хватит кислорода!"
      : g.air <= cost + 7 || g.roof <= 12
        ? "Пора наверх! Запас на исходе."
        : full
          ? "Рюкзак полон. Решите, что оставить."
          : g.note ||
            (g.cache?.floor === g.floor
              ? "Под крестом ваша находка."
              : "Бейте по светлым камням. Стрелка — спуск.");
  return (
    <>
      <header inert={!!modal || !!g.pending || g.mode === "danger"}>
        <div className="row">
          <Pickaxe className="logo" />
          <h1>Штольня</h1>
          <button
            aria-label="Звук"
            aria-pressed={sound}
            onClick={() => mute(!sound)}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button aria-label="Как играть" onClick={() => show("Как играть")}>
            <CircleHelp />
          </button>
        </div>
      </header>
      <main inert={!!modal || !!g.pending || g.mode === "danger"}>
        {!saved && <p>Сохранение недоступно</p>}
        <div className="title row">
          <Layers />
          {mine
            ? "Этаж " + g.floor + " · " + g.floor * 5 + " м"
            : "Поверхность"}
        </div>
        {mine ? (
          <>
            <div className="meters">
              {meter(true, g.air, airCapacity(g))}
              {meter(false, g.roof, 100 + 25 * g.levels[3])}
            </div>
            {g.cavern && (
              <div className="cavern">
                Кристальная полость · больше жил и жеод
              </div>
            )}
            <div className="shaft">
              <Rail g={g} />
              <div className="wall" key={g.floor}>
                <canvas ref={canvas} width="1200" height="960" />
                <div className="grid">
                  {g.hits.map((h, i) => {
                    const b = block(g, i);
                    return (
                      <button
                        key={i}
                        disabled={!b.lit}
                        aria-label={
                          (b.marked
                            ? "Крест"
                            : b.chute
                              ? "Спуск"
                              : !b.lit
                                ? "Проход закрыт"
                                : b.glint !== undefined
                                  ? "Камень с бликом"
                                  : "Камень") +
                          " №" +
                          (i + 1)
                        }
                        onClick={(e) => {
                          const next = strike(g, i);
                          tap(sound, h + 1 === b.hp, b.glint !== undefined);
                          const find = next.pending ?? next.bag[g.bag.length];
                          if (find?.geode) pulse(sound);
                          if (
                            !matchMedia("(prefers-reduced-motion: reduce)")
                              .matches
                          ) {
                            pick.current?.animate(
                              [
                                { transform: "rotate(0deg)" },
                                { transform: "rotate(-19deg)" },
                                { transform: "rotate(0deg)" },
                              ],
                              260,
                            );
                            for (let n = 0; n < 7; n++) {
                              const chip = document.createElement("span");
                              chip.className = "chip";
                              e.currentTarget.parentElement!.append(chip);
                              chip.style.left = (i % 5) * 20 + 10 + "%";
                              chip.style.top =
                                Math.floor(i / 5) * 25 + 12 + "%";
                              const x = Math.random() * 80 - 40;
                              chip.animate(
                                [
                                  { transform: "translate(0,0)" },
                                  {
                                    transform:
                                      "translate(" +
                                      x +
                                      "px,-24px) rotate(90deg)",
                                    offset: 0.35,
                                  },
                                  {
                                    transform:
                                      "translate(" +
                                      x * 1.6 +
                                      "px,40px) rotate(190deg)",
                                    opacity: 0,
                                  },
                                ],
                                300 + Math.random() * 150,
                              ).onfinish = () => chip.remove();
                            }
                          }
                          e.currentTarget.animate(
                            [
                              {
                                background: "#ffd48861",
                                transform: "translateY(4px)",
                              },
                              { background: "transparent", transform: "none" },
                            ],
                            190,
                          );
                          set(next);
                        }}
                      >
                        {b.chute && <ArrowDown className="chute" />}
                        {h > 0 && h < b.hp && (
                          <span>{"◆".repeat(b.hp - h)}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <svg
                  ref={pick}
                  className="pick"
                  viewBox="0 0 180 180"
                  aria-hidden="true"
                >
                  <path
                    fill="#8d5026"
                    stroke="#26170e"
                    strokeWidth="4"
                    d="M45 29L57 20 186 165 162 184Z"
                  />
                  <path fill="#d28d48" d="M58 42L62 37 169 162Z" />
                  <path
                    fill="#565354"
                    stroke="#161414"
                    strokeWidth="4"
                    d="M5 123Q21 29 146 4L114 24Q51 49 5 123"
                  />
                  <path fill="#bcb5a2" d="M7 115Q39 44 138 8Q35 34 7 115" />
                  <path
                    fill="#423832"
                    stroke="#1a1614"
                    strokeWidth="4"
                    d="M31 41L57 20 84 51 57 75Z"
                  />
                  <path fill="#978979" d="M34 42L56 23 59 29 37 47Z" />
                  <path
                    stroke="#462712"
                    strokeWidth="23"
                    d="M127 124L179 182"
                  />
                  <path
                    stroke="#93673f"
                    strokeWidth="4"
                    strokeDasharray="3 6"
                    d="M119 133L169 190"
                  />
                </svg>
                {inscription(g) && <em>«{inscription(g)}»</em>}
              </div>
            </div>
            <div className="hint row" role="status">
              <Lightbulb />
              {hint}
            </div>
            <section>
              <div className="row">
                <Backpack />
                Рюкзак{pocket(g) && <small> · Защита: {safeSlots(g)}</small>}
                <b>
                  {g.bag.length} / {capacity(g)}
                </b>
              </div>
              <div className="slots">
                {Array.from({ length: capacity(g) }, (_, i) => i).map((i) => {
                  const item = g.bag[i];
                  return (
                    <button
                      className={rawClass(item)}
                      disabled={!item}
                      key={i}
                      onClick={() => show(String(i))}
                    >
                      {item ? (
                        <>
                          <i />
                          {item.grams} г
                        </>
                      ) : (
                        <span>+</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
            <button className="primary" onClick={() => set(home(g))}>
              <ArrowUp />
              На поверхность · −{cost}% O₂
            </button>
          </>
        ) : (
          <>
            <div className="row balance">
              Рекорд · этаж {g.record}
              <b>{g.coins}</b>
              <Coins />
            </div>
            {g.cache && (
              <p>На следующем спуске ищите крест на этаже {g.cache.floor}.</p>
            )}
            {s && (
              <Assay
                g={g}
                set={set}
                ring={(step, tier) => chime(sound, step, tier)}
              />
            )}
            <button
              className="primary"
              disabled={!!s}
              onClick={() => set(descend(g))}
            >
              <ArrowDown />В шахту · этаж 1
            </button>
            {g.record >= 4 && (
              <button
                className="wide"
                disabled={!!s || g.coins < liftPrice}
                onClick={() => set(descend(g, true))}
              >
                Лифт на этаж {g.record - 2} · {liftPrice} мон.
              </button>
            )}
            <div className="choices surfaceLinks">
              <button onClick={() => show("Атлас коллекционера")}>
                <Gem />
                Атлас {g.atlas.length}/{minerals.length}
              </button>
              <button onClick={() => show("Витрина")}>
                Витрина {g.display.length}/3
              </button>
            </div>
            {!s && (
              <Assay
                g={g}
                set={set}
                ring={(step, tier) => chime(sound, step, tier)}
              />
            )}
            <section>
              {g.plans.map((id) => (
                <small key={id}>{plans[id]}</small>
              ))}
              <h2>
                <Hammer />
                Верстак
              </h2>
              {gear.map((name, i) => {
                const level = g.levels[i];
                return (
                  <article className="tool" key={name}>
                    <div>
                      {name} · {level}/6
                      <small>{i === 4 ? packEffects[level] : effects[i]}</small>
                    </div>
                    <button
                      disabled={level >= 6 || g.coins < price(level)}
                      aria-label={"Улучшить: " + name}
                      onClick={() => set(upgrade(g, i))}
                    >
                      {level === 6 ? "Предел" : price(level) + " мон."}
                    </button>
                  </article>
                );
              })}
            </section>
          </>
        )}
      </main>
      {(modal || g.pending || g.mode === "danger") && (
        <div className="veil">
          <section role="dialog" aria-modal="true">
            {g.pending ? (
              <>
                <h2>Рюкзак полон</h2>
                <p>
                  {g.pending.raw}, {g.pending.grams} г. Какой камень оставить
                  вместо него?
                </p>
                <div className="swap">
                  {g.bag.map((t, i) => (
                    <button
                      className={rawClass(t)}
                      key={i}
                      onClick={() => set(swap(g, i))}
                    >
                      {t.raw} · {t.grams} г
                    </button>
                  ))}
                </div>
                <button className="primary" onClick={() => set(home(g))}>
                  Наверх · −{cost}% O₂
                </button>
                <small>
                  При подъёме новая находка останется здесь.
                  {g.air <= cost ? " Воздуха не хватит!" : ""}
                </small>
                <button
                  onClick={() =>
                    set({ ...g, pending: null, note: "Находка оставлена" })
                  }
                >
                  Оставить новую находку
                </button>
              </>
            ) : modal ? (
              <>
                <button className="close" aria-label="Закрыть" onClick={close}>
                  <X />
                </button>
                {modal === "Как играть" ? (
                  <>
                    <h2>{modal}</h2>
                    <p>
                      Начните у входа сверху. Свет падает на камни рядом с
                      открытым ходом. Ромбы показывают, сколько ударов осталось.
                      Пробейте камень со стрелкой, чтобы спуститься ниже.
                    </p>
                    <p>
                      Тонкий блик тянется к соседней жиле. Звон при ударе
                      подтверждает, что она рядом.
                    </p>
                    <p>
                      Удар отнимает 3% кислорода и ослабляет свод. Оставьте на
                      подъём больше 4% кислорода за каждый этаж. При нуле
                      придётся спасать рюкзак.
                    </p>
                    <p>
                      На схеме флажок отмечает рекорд, крест — потерянный
                      камень. Вернуть его можно только в следующем спуске.
                    </p>
                    <p>
                      Обычный камень открывается одним ударом, жеода или редкая
                      находка — тремя. Двойной блик указывает на богатую жилу.
                      Каждый камень в витрине прибавляет 5% кислорода.
                    </p>
                    <p>
                      Первый сейф-карман открывается на третьем уровне рюкзака,
                      второй — на шестом. Дедовская лебёдка доступна один раз,
                      если среди находок есть редкая или лучше. Отказ сохранит
                      её.
                    </p>
                  </>
                ) : modal === "Витрина" ? (
                  <Showcase g={g} set={set} />
                ) : modal === "Атлас коллекционера" ? (
                  <>
                    <h2>{modal}</h2>
                    <Atlas g={g} />
                  </>
                ) : (
                  <>
                    <h2>{g.bag[+modal].raw}</h2>
                    {g.bag[+modal].grams} г · Глубина {g.bag[+modal].depth} м
                    <p>Пробирщик определит минерал на поверхности.</p>
                  </>
                )}
              </>
            ) : (
              <>
                <h2>{g.roof ? "Кислород закончился" : "Обвал!"}</h2>
                {atRisk(g) && (
                  <>
                    <button
                      disabled={busy}
                      className="primary"
                      onClick={savePack}
                    >
                      {free ? "Дедовская лебёдка" : "Аварийная лебёдка"}
                    </button>
                    <small>
                      {free
                        ? "Один раз бесплатно"
                        : g.spare
                          ? "Уже в снаряжении"
                          : "Демопокупка без списания денег"}{" "}
                      · Спасти рюкзак
                    </small>
                    {failed && (
                      <p role="alert">
                        Покупка не завершена. Попробуйте ещё раз.
                      </p>
                    )}
                  </>
                )}
                <p>
                  {s &&
                    pocket(g) &&
                    (safeSlots(g) === 2
                      ? "Два лучших камня защищены. "
                      : "Сейф-карман сохранит самый дорогой камень. ")}
                  {atRisk(g)
                    ? "Без лебёдки лучшую из потерянных находок можно вернуть только в следующем спуске."
                    : s
                      ? ""
                      : "Вы выбрались налегке."}
                </p>
                <button
                  disabled={busy}
                  onClick={() => {
                    fail(false);
                    set(home(g));
                  }}
                >
                  {atRisk(g) ? "Оставить рюкзак" : "Наверх"}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
