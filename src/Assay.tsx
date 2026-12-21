import { useState } from "react";
import { Scale, Package, ShieldCheck } from "lucide-react";
import { Specimen } from "./Collection";
import { type Game, tiers, minerals, salePrice } from "./game";
import {
  reveal,
  chest,
  chestOdds,
  chestPrice,
  cut,
  finish,
  bulkCount,
  bulkSell,
  rates,
  canCut,
  assayClass,
  planChance,
  payouts,
} from "./loot";
import { insure, sponsoredChest } from "./platform";

type Props = {
  g: Game;
  set: (g: Game) => void;
  ring: (step: number, tier: number) => void;
};
export function Assay({ g, set, ring }: Props) {
  const [busy, wait] = useState(false),
    [failed, fail] = useState(false);
  const item = g.bag[0];
  const guaranteed = g.pulls % 5 === 4;
  function open() {
    fail(false);
    const next = reveal(g);
    ring(next.step, item.tier);
    set(next);
  }
  const step = item?.facets ?? 0;
  async function attempt(action: "insurance" | "chest" | "risk") {
    wait(true);
    fail(false);
    try {
      const next =
        action === "insurance"
          ? await insure(g)
          : action === "chest"
            ? await sponsoredChest(g)
            : cut(g);
      if (next === g) {
        fail(true);
        return;
      }
      set(next);
      if (action === "chest") window.scrollTo(0, 0);
      else ring(next.bag[0].value > item.value ? 3 : 1, item.tier);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  const error = failed && (
    <small role="alert">
      Звёзды и реклама в веб-версии недоступны. Ничего не списано.
    </small>
  );
  if (!item)
    return (
      <section className="chest">
        <h2>
          <Package />
          Запечатанный ящик экспедиции
        </h2>
        <small>Внутри одна жеода. Каждый пятый ящик — редкий или лучше.</small>
        <div className="odds">
          {tiers.map((t, i) => (
            <span key={t} className={"tier" + i}>
              {t} <b>{chestOdds(g.pulls)[i]}%</b>
              <small>Оценка от {payouts[i]} мон.</small>
            </span>
          ))}
        </div>
        <small>
          {planChance(g)
            ? "Шанс получить ещё и чертёж — 4%."
            : "Все чертежи собраны."}
        </small>
        <div className="seals">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={i < g.pulls % 5 ? "used" : ""} />
          ))}
        </div>
        <small>
          {guaranteed
            ? "Гарантия в этом ящике"
            : "До гарантии: " + (5 - (g.pulls % 5))}
        </small>
        <button
          className="wide"
          disabled={busy || g.coins < chestPrice}
          onClick={() => {
            set(chest(g));
            window.scrollTo(0, 0);
          }}
        >
          Купить за {chestPrice} мон.
        </button>
        <button
          disabled={busy}
          className="sponsor"
          onClick={() => attempt("chest")}
        >
          Открыть за звёзды или рекламу
        </button>
        {error}
      </section>
    );
  return (
    <section className={assayClass(g)}>
      <h2>
        <Scale />
        Весы пробирщика <b>{g.bag.length} шт.</b>
      </h2>
      {bulkCount(g) >= 2 && (
        <button
          disabled={busy}
          className="bulk"
          onClick={() => {
            set(bulkSell(g));
            ring(3, 0);
          }}
        >
          Оценить и продать обычные
        </button>
      )}
      {g.step < 3 ? (
        <button className={"shell stage" + g.step} onClick={open}>
          <span>
            {item.raw} · {item.grams} г
          </span>
          <svg key={g.step} viewBox="0 0 180 135" aria-hidden="true">
            <ellipse cx="90" cy="121" rx="77" ry="8" fill="#100d0b" />
            <path
              fill="#544b43"
              stroke="#a39076"
              d="M26 85L39 38 77 12 132 24 156 70 132 110 70 122 37 108Z"
            />
            <path fill="#857463" d="M26 85L39 38 77 12 71 44Z" />
            <path fill="#a18e77" d="M71 44L77 12 132 24 108 39Z" />
            <path fill="#716452" d="M71 44L108 39 126 74 81 91 44 78Z" />
            <path
              fill="#332d2a"
              d="M26 85L44 78 81 91 126 74 156 70 132 110 70 122 37 108Z"
            />
            <path fill="#211c18" d="M81 91L126 74 132 110 70 122Z" />
            {g.step > 0 && (
              <g stroke="currentColor" strokeWidth={g.step} fill="none">
                <path d="M77 12L92 38 73 56 99 70 91 93" />
                {g.step === 2 && (
                  <path d="M91 93L70 122 M73 56L55 51 26 85 M99 70L128 52 156 70 M92 38L116 30 132 24" />
                )}
              </g>
            )}
          </svg>
          <strong>
            {["Надколоть", "Расколоть · 2 / 3", "Отполировать · 3 / 3"][g.step]}
          </strong>
        </button>
      ) : (
        <>
          <div className="prize" key={item.cut} role="status">
            <Specimen item={item} />
            <strong>
              {tiers[item.tier]} · {minerals[item.kind]}
            </strong>
            <small>
              {item.grams} г · {item.depth ? item.depth + " м" : "Экспедиция"} ·{" "}
              {item.flaw}
            </small>
            {item.trait && <div>{item.trait}</div>}
            {item.cut && <div>{item.cut}</div>}
          </div>
          <div className="choices">
            <button
              className="sell"
              disabled={busy}
              onClick={() => set(finish(g, true))}
            >
              Продать за {salePrice(g, item)}
            </button>
            <button
              disabled={busy || g.display.length >= 3}
              onClick={() => set(finish(g, false))}
            >
              В витрину · {g.display.length}/3
            </button>
            {canCut(g) && (
              <>
                <button disabled={busy} onClick={() => attempt("risk")}>
                  Огранить (риск)
                </button>
                <button disabled={busy} onClick={() => attempt("insurance")}>
                  <ShieldCheck />
                  Ювелирная страховка
                </button>
              </>
            )}
          </div>
          {canCut(g) && (
            <>
              <small>
                Грань {step + 1} из 3 · {Math.round(rates[step] * 100)}% на ×
                {2 ** (step + 1)}. При сколе останется 30% начальной оценки (
                {Math.max(1, Math.round((item.original ?? item.value) * 0.3))}{" "}
                мон.).
              </small>
              <small>
                Страховка сохраняет текущую цену при сколе.{" "}
                {g.trial ? "1 пробная бесплатно" : "Далее — звёзды или реклама"}
                .
              </small>
            </>
          )}
          {error}
        </>
      )}
    </section>
  );
}
