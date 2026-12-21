import { move } from "./loot";
import {
  row,
  bonuses,
  salePrice,
  tiers,
  baseTier,
  minerals,
  type Stone,
  type Game,
} from "./game";
const hues = [
  195, 43, 151, 272, 349, 212, 29, 177, 322, 185, 356, 140, 229, 204, 278, 19,
];
export function Specimen({ item: s }: { item: Stone }) {
  const n = s.grams + s.kind * 7 + s.depth;
  const points = Array.from({ length: 7 + (n % 4) }, (_, i) => {
    const t = (i * 2 * Math.PI) / (7 + (n % 4));
    const r = 35 + 9 * Math.sin(i * 2.3 + n * 7);
    return [50 + Math.cos(t) * r, 49 + Math.sin(t) * r];
  });
  return (
    <svg viewBox="0 0 100 100" className="sample" aria-label={minerals[s.kind]}>
      <ellipse cx="50" cy="88" rx="38" ry="6" fill="#130c09" opacity=".65" />
      {points.map(([x, y], i) => (
        <polygon
          key={i}
          points={
            x +
            "," +
            y +
            " " +
            points[(i + 1) % points.length].join(",") +
            " " +
            (38 + (n % 20)) +
            ",40"
          }
          fill={
            "hsl(" +
            hues[s.kind] +
            " " +
            (s.kind === 0 || s.kind === 13 ? 20 : 47) +
            "% " +
            (35 + (90 - y) * 0.38 + (i % 3) * 6) +
            "%)"
          }
          stroke="#fff3"
          strokeWidth=".6"
        />
      ))}
      {s.flaw === "Скол" ? (
        <path fill="#201917" d="M73 27L62 42L86 38Z" />
      ) : (
        s.flaw !== "Без изъянов" && (
          <path
            stroke="#181518"
            fill="none"
            strokeWidth="2"
            d="M53 20L40 40L54 44L42 68"
          />
        )
      )}
    </svg>
  );
}
export function Showcase({ g, set }: { g: Game; set: (g: Game) => void }) {
  return (
    <>
      <h2>Витрина · {g.display.length}/3</h2>
      <p>
        Каждый выставленный камень даёт +5% O₂ на весь спуск. Сейчас +
        {5 * g.display.length}%.
      </p>
      {(["display", "shelf"] as const).map((from) => (
        <div key={from}>
          {from === "shelf" && <h2>В запасе · {g.shelf.length}</h2>}
          <div className="shelf">
            {g[from].map((item, i) => (
              <figure key={i} className={"tier" + item.tier}>
                <Specimen item={item} />
                <figcaption>
                  {minerals[item.kind]}
                  <small>
                    {tiers[item.tier]} · {item.grams} г<br />
                    {item.depth ? item.depth + " м" : "Экспедиция"} ·{" "}
                    {item.flaw}
                    <br />
                    {item.trait} {item.cut}
                  </small>
                </figcaption>
                <button
                  disabled={from === "shelf" && g.display.length >= 3}
                  onClick={() => set(move(g, from, i))}
                >
                  {from === "shelf" ? "В витрину" : "Снять"}
                </button>
                <button onClick={() => set(move(g, from, i, true))}>
                  Продать за {salePrice(g, item)}
                </button>
              </figure>
            ))}
            {from === "display" &&
              Array.from({ length: 3 - g.display.length }, (_, i) => (
                <figure className="empty" key={"slot" + i}>
                  Свободно
                </figure>
              ))}
          </div>
        </div>
      ))}
    </>
  );
}
export function Rail({ g }: { g: Game }) {
  const start = Math.max(1, g.floor - 2);
  const steps = [
    ...new Set([
      start,
      start + 1,
      start + 2,
      start + 3,
      g.record,
      g.cache?.floor ?? g.record,
    ]),
  ].sort((a, b) => a - b);
  return (
    <aside aria-label="Ствол шахты">
      {steps.map((n) => (
        <div
          key={n}
          className={n === g.floor ? "here" : n < g.floor ? "passed" : ""}
          aria-current={n === g.floor ? "step" : undefined}
        >
          {n}
          {n === g.cache?.floor && <strong aria-label="Завал">×</strong>}
          {n === g.record && <sup aria-label="Рекорд">⚑</sup>}
        </div>
      ))}
    </aside>
  );
}

export function Atlas({ g }: { g: Game }) {
  return (
    <>
      <p>
        Открыто {g.atlas.length} / {minerals.length}
      </p>
      {tiers.map((name, tier) => {
        const progress = row(g, tier);
        return (
          <div key={name} className={"group tier" + tier}>
            <strong>
              {progress.complete ? "✓ " : ""}
              {name} · {progress.count}/{progress.total}
            </strong>
            <small>
              {bonuses[tier]} {progress.complete ? "· действует" : ""}
            </small>
            <div className="atlas">
              {minerals.map((title, i) => {
                if (baseTier(i) !== tier) return null;
                const item = g.atlas.find((s) => s.kind === i);
                return (
                  <div key={title}>
                    {item ? <Specimen item={item} /> : <i />}
                    {item ? title : "???"}
                    {item && (
                      <small>
                        {item.value} мон. · {item.cut ?? item.flaw}
                      </small>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}
