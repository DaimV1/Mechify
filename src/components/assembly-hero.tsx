import { useState } from "react";
import { ArrowUpRight, RotateCcw } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { computeFit } from "@/lib/calculators/iso286";
import { tx, useLocale } from "@/lib/i18n/locale";
import { ShaftBlueprint } from "./shaft-blueprint";
import "./assembly-hero.css";

const MIN = 16;
const MAX = 40;
const FIT = "H7/g6";

export function AssemblyHero() {
  const { locale } = useLocale();
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const slider = "hero-shaft-diameter";
  const [diameter, setDiameter] = useState(() => {
    const d = Number(new URLSearchParams(search).get("shaft"));
    return Number.isInteger(d) && d >= MIN && d <= MAX ? d : 25;
  });
  const [replay, setReplay] = useState(0);
  const fit = computeFit(diameter, FIT);
  const title = tx(locale, "Glijlager met flens", "Flanged bushing");
  const replayLabel = tx(locale, "Tekening opnieuw opbouwen", "Replay drawing");

  function resize(value: number) {
    setDiameter(value);
    const params = new URLSearchParams(search);
    params.set("shaft", String(value));
    navigate({ search: params.toString(), hash }, { replace: true, preventScrollReset: true });
  }

  return (
    <section className="shaft-panel" aria-label={title}>
      <div className="shaft-title">
        <span>
          <b>01</b> / {title}
        </span>
        <button
          type="button"
          onClick={() => setReplay((n) => n + 1)}
          aria-label={replayLabel}
          title={replayLabel}
        >
          <RotateCcw size={16} aria-hidden />
          <span>{tx(locale, "Opnieuw", "Replay")}</span>
        </button>
      </div>
      <div className="shaft-stage">
        <ShaftBlueprint diameter={diameter} locale={locale} replay={replay} />
      </div>
      <div className="shaft-control">
        <div className="shaft-line">
          <label htmlFor={slider}>{tx(locale, "Asdiameter", "Shaft diameter")}</label>
          <strong>Ø{diameter} mm</strong>
        </div>
        <input
          id={slider}
          type="range"
          min={MIN}
          max={MAX}
          step={1}
          value={diameter}
          aria-valuetext={diameter + " mm"}
          onChange={(e) => resize(e.currentTarget.valueAsNumber)}
          ref={(input) => {
            if (input) {
              const progress = ((diameter - MIN) / (MAX - MIN)) * 100;
              input.style.backgroundSize = `${progress}% 3px, 100% 3px`;
            }
          }}
        />
        <div className="shaft-line">
          <span>
            {tx(locale, "Speling", "Clearance")}{" "}
            <output htmlFor={slider}>{fit ? fit.minC + "–" + fit.maxC + " µm" : "—"}</output>
          </span>
          <Link
            to={"/tools/fit-tolerances?" + new URLSearchParams({ d: String(diameter), fit: FIT })}
          >
            {tx(locale, "Bekijk", "View")} {FIT}
            <ArrowUpRight size={16} aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
