import { Specimen, Shelf, Rail } from "./Collection";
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
  Scale,
  Hammer,
  Gem,
  X,
  Coins,
  Layers,
} from "lucide-react";
import {
  block,
  descend,
  gear,
  home,
  minerals,
  climbCost,
  inscription,
  price,
  upgrade,
  effects,
  strike,
  type Stone,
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
function passport(s: Stone) {
  return (
    <article>
      <Gem />
      {minerals[s.kind]} · {s.grams} г · {s.depth} м
      <small>
        {s.flaw} · Оценка — {s.value} мон.
      </small>
    </article>
  );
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
    [clean, wash] = useState(false),
    [saved, status] = useState(true);
  const pick = useRef<SVGSVGElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    status(platform.save(g));
    if (canvas.current) draw(canvas.current, g);
  }, [g]);
  const mine = g.mode !== "home",
    s = g.bag[0],
    full = g.bag.length === 4;
  const close = () => show("");
  const finish = (sell: boolean) => {
    set({
      ...g,
      bag: g.bag.slice(1),
      coins: g.coins + (sell ? s.value : 0),
      shelf: sell ? g.shelf : [s, ...g.shelf],
    });
    wash(false);
  };
  const [busy, wait] = useState(false),
    [failed, fail] = useState(false);
  const cost = climbCost(g.floor);
  const free = g.gift && !g.spare;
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
          ? "Рюкзак полон. Пора наверх."
          : g.note ||
            (g.cache?.floor === g.floor
              ? "Под крестом ваша находка."
              : "Бейте по светлым камням. Стрелка — спуск.");
  return (
    <>
      <header inert={!!modal || g.mode === "danger"}>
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
      <main inert={!!modal || g.mode === "danger"}>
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
              {meter(true, g.air, 100 + 25 * g.levels[1])}
              {meter(false, g.roof, 100 + 25 * g.levels[3])}
            </div>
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
                        disabled={full || !b.lit}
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
                Рюкзак<b>{g.bag.length} / 4</b>
              </div>
              <div className="slots">
                {[0, 1, 2, 3].map((i) => {
                  const item = g.bag[i];
                  return (
                    <button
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
            <section>
              <h2>
                <Scale />
                Весы пробирщика
              </h2>
              {s ? (
                <>
                  <div className={clean ? "scale weighed" : "scale"}>
                    {clean ? <Specimen item={s} /> : <i />}
                    <div />
                  </div>
                  {clean ? (
                    passport(s)
                  ) : (
                    <p>
                      {s.raw}, {s.grams} г · {s.depth} м
                    </p>
                  )}
                  {clean ? (
                    <div className="row">
                      <button onClick={() => finish(false)}>На полку</button>
                      <button onClick={() => finish(true)}>
                        Продать за {s.value}
                      </button>
                    </div>
                  ) : (
                    <button
                      className="primary"
                      onClick={() => {
                        tap(sound, true);
                        wash(true);
                      }}
                    >
                      Очистить и взвесить
                    </button>
                  )}
                </>
              ) : (
                <p>
                  {g.cache
                    ? "На следующем спуске ищите крест на этаже " +
                      g.cache.floor +
                      "."
                    : "Все камни разобраны. Можно спускаться."}
                </p>
              )}
            </section>
            <button
              className="primary"
              disabled={!!s}
              onClick={() => set(descend(g))}
            >
              <ArrowDown />В шахту
            </button>
            <button className="wide" onClick={() => show("Моя полка")}>
              <Gem />
              Моя полка · {g.shelf.length}
            </button>
            <section>
              <h2>
                <Hammer />
                Верстак
              </h2>
              {gear.map((name, i) => {
                const level = g.levels[i];
                return (
                  <article className="tool" key={name}>
                    <div>
                      {name} · {level}/3<small>{effects[i]}</small>
                    </div>
                    <button
                      disabled={level >= 3 || g.coins < price(level)}
                      aria-label={"Улучшить: " + name}
                      onClick={() => set(upgrade(g, i))}
                    >
                      {level === 3 ? "Предел" : price(level) + " мон."}
                    </button>
                  </article>
                );
              })}
            </section>
          </>
        )}
      </main>
      {(modal || g.mode === "danger") && (
        <div className="veil">
          <section role="dialog" aria-modal="true">
            {modal ? (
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
                      Наверху очистите находки. Оставьте их на полке или
                      продайте, чтобы купить снаряжение.
                    </p>
                  </>
                ) : modal === "Моя полка" ? (
                  <>
                    <h2>{modal}</h2>
                    {g.shelf.length ? (
                      <Shelf items={g.shelf} />
                    ) : (
                      "Полка пока пуста"
                    )}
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
                {s && (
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
                  {g.bag.length
                    ? "Без лебёдки рюкзак останется внизу. Лучшую находку можно вернуть только в следующем спуске."
                    : "Вы выбрались налегке."}
                </p>
                <button
                  disabled={busy}
                  onClick={() => {
                    fail(false);
                    set(home(g));
                  }}
                >
                  {s ? "Оставить рюкзак" : "Наверх"}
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
