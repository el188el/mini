import { useState } from "react";
import { Scale, Package, ShieldCheck } from "lucide-react";
import { Specimen } from "./Collection";
import { type Game, tiers, minerals } from "./game";
import { reveal, chest, chestOdds, chestPrice, cut, finish } from "./loot";
import { platform } from "./platform";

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
    const next = reveal(g);
    ring(next.step, item.tier);
    set(next);
  }
  async function facet(insured: boolean) {
    wait(true);
    fail(false);
    try {
      if (insured && !(await platform.purchase("insurance"))) {
        fail(true);
        return;
      }
      const next = cut(g, insured);
      set(next);
      ring(next.bag[0].value > item.value ? 3 : 1, next.bag[0].tier);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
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
            </span>
          ))}
        </div>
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
          disabled={g.coins < chestPrice}
          onClick={() => {
            set(chest(g));
            window.scrollTo(0, 0);
          }}
        >
          Купить за {chestPrice} мон.
        </button>
      </section>
    );
  return (
    <section className={"assay tier" + item.tier}>
      <h2>
        <Scale />
        Весы пробирщика <b>{g.bag.length} шт.</b>
      </h2>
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
            {["Надколоть", "Расколоть", "Отполировать"][g.step]} · {g.step + 1}{" "}
            / 3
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
          <div className="row">
            <button disabled={busy} onClick={() => set(finish(g, false))}>
              На полку
            </button>
            <button
              className="sell"
              disabled={busy}
              onClick={() => set(finish(g, true))}
            >
              Продать за {item.value}
            </button>
          </div>
          {!item.cut && (
            <details>
              <summary>Огранка с риском</summary>
              <small>
                65% — цена ×2 или ×3{item.tier < 3 ? " и редкость выше" : ""}.
                35% — скол и потеря половины цены. Одна попытка.
              </small>
              <button
                className="wide"
                disabled={busy}
                onClick={() => facet(false)}
              >
                Рискнуть
              </button>
              <button
                className="wide"
                disabled={busy}
                onClick={() => facet(true)}
              >
                <ShieldCheck />
                Ювелирная страховка
              </button>
              <small>
                Сразу огранить с защитой от скола. Демопокупка без списания
                денег.
              </small>
              {failed && <p role="alert">Покупка не завершена</p>}
            </details>
          )}
        </>
      )}
    </section>
  );
}
