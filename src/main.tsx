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
  rescue,
  strike,
  type Stone,
} from "./game";
import { platform } from "./platform";
import { draw } from "./art";
import "./style.css";

let audio: AudioContext | undefined;
function tap(sound: boolean, broken = false) {
  navigator.vibrate?.(broken ? [18, 35, 14] : 12);
  if (!sound || !window.AudioContext) return;
  const a = (audio ??= new AudioContext());
  void a.resume();
  for (const f of [110, broken ? 490 : 870, 1530]) {
    const o = a.createOscillator(),
      v = a.createGain(),
      t = a.currentTime;
    o.type = f === 110 ? "triangle" : "sine";
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.62, t + 0.12);
    v.gain.setValueAtTime(f === 110 ? 0.23 : 0.042, t);
    v.gain.exponentialRampToValueAtTime(0.0001, t + (broken ? 0.36 : 0.14));
    o.connect(v).connect(a.destination);
    o.start();
    o.stop(t + 0.4);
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
function meter(air: boolean, n: number) {
  return (
    <div className={n <= 30 ? "low" : air ? "air" : "roof"}>
      <div className="row">
        {air ? <Wind /> : <Mountain />}
        {air ? "Кислород" : "Прочность свода"}
        <b>{n}%</b>
      </div>
      <div className="track">
        <div style={{ width: Math.min(n, 100) + "%" }} />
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
  const hint = full
    ? "Рюкзак полон. Пора наверх."
    : Math.min(g.air, g.roof) <= 30
      ? "Опасно! Поднимитесь на поверхность."
      : g.note ||
        (g.cache
          ? "Белый крест — ваша находка под завалом."
          : "Бейте киркой по золотистым прожилкам");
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
          {mine ? "Глубина " + g.depth + " м" : "Поверхность"}
        </div>
        {mine ? (
          <>
            <div className="meters">
              {meter(true, g.air)}
              {meter(false, g.roof)}
            </div>
            <div className="wall">
              <canvas ref={canvas} width="1200" height="960" />
              <div className="grid">
                {g.hits.map((h, i) => {
                  const b = block(g, i);
                  return (
                    <button
                      key={i}
                      disabled={full || h === b.hp}
                      aria-label={
                        (b.marked ? "Крест" : b.vein ? "Жила" : "Порода") +
                        " №" +
                        (i + 1)
                      }
                      onClick={(e) => {
                        const next = strike(g, i);
                        tap(sound, h + 1 === b.hp);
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
                            chip.style.top = Math.floor(i / 5) * 25 + 12 + "%";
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
                      {h > 0 && h < b.hp && <span>{"◆".repeat(b.hp - h)}</span>}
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
                <path stroke="#462712" strokeWidth="23" d="M127 124L179 182" />
                <path
                  stroke="#93673f"
                  strokeWidth="4"
                  strokeDasharray="3 6"
                  d="M119 133L169 190"
                />
              </svg>
              {g.depth >= 11 && g.run % 3 === 1 && (
                <em>«Слой −11. Здесь мы оставили сломанную кирку»</em>
              )}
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
              На поверхность
            </button>
          </>
        ) : (
          <>
            <div className="row balance">
              Спуск № {g.run}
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
                    <i />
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
                    ? "На следующем спуске ищите белый крест."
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
                const cost = [16, 8, 10][i];
                async function buy(mock = false) {
                  if (mock && !(await platform.purchase(i))) return;
                  set({
                    ...g,
                    coins: g.coins - (mock ? 0 : cost),
                    tools: g.tools.map((v, j) => v || j === i),
                  });
                }
                return (
                  <article key={name}>
                    {name}
                    <small>
                      {
                        [
                          "Спасёт рюкзак один раз",
                          "Ещё 36% кислорода на один спуск",
                          "Ещё 40% прочности на один спуск",
                        ][i]
                      }
                    </small>
                    {g.tools[i] ? (
                      "Взято"
                    ) : (
                      <div className="row">
                        <button disabled={g.coins < cost} onClick={() => buy()}>
                          {cost} мон.
                        </button>
                        {g.run > 1 && (
                          <button onClick={() => buy(true)}>
                            Проба без оплаты
                          </button>
                        )}
                      </div>
                    )}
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
                      Нажимайте на камни с золотистыми жилками. Чем гуще блеск,
                      тем ценнее находка. Ромбы показывают, сколько ударов
                      осталось.
                    </p>
                    <p>
                      Каждый удар расходует кислород и ослабляет свод. При нуле
                      вы потеряете рюкзак. Подъём безопасен и не требует
                      воздуха.
                    </p>
                    <p>
                      Наверху очистите находки. Оставьте их на полке или
                      продайте, чтобы купить снаряжение.
                    </p>
                  </>
                ) : modal === "Моя полка" ? (
                  <>
                    <h2>{modal}</h2>
                    {g.shelf.length
                      ? g.shelf.map((item, i) => (
                          <div key={i}>{passport(item)}</div>
                        ))
                      : "Полка пока пуста"}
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
                {rescue(g) === "Дедовская лебёдка" && (
                  <p>Можно один раз бесплатно вытащить рюкзак.</p>
                )}
                {rescue(g) && (
                  <button
                    className="primary"
                    onClick={() => set(home(g, true))}
                  >
                    {rescue(g)} · Спасти рюкзак
                  </button>
                )}
                <p>
                  {g.bag.length
                    ? "Без лебёдки рюкзак останется внизу. Лучшую находку можно вернуть только в следующем спуске."
                    : "Вы выбрались налегке."}
                </p>
                <button onClick={() => set(home(g))}>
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
