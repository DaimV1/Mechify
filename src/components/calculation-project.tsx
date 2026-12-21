import { useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { FolderOpen, Printer } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-context";
import { TOOLS, toolHref, type Tool } from "@/lib/tools";
import { drawingLimits, parseDimension } from "@/lib/calculators/measurement";
import "./calculation-project.css";

const key = "mechify-projects-v1";
type Snapshot = {
  revision?: 2 | 3;
  tool: string;
  project: string;
  time: number;
  locale: "nl" | "en";
  query: string;
  inputs: string[];
  results: string[];
};

const changedInRevision3 = new Set([
  "bearing-life",
  "shaft-diameter",
  "units",
  "pneumatic-cylinder",
  "drive-power",
  "taper",
  "tolerance-stack",
]);

function needsRecheck(s: Snapshot) {
  if (changedInRevision3.has(s.tool)) return s.revision !== 3;
  return (
    s.revision !== 2 &&
    s.revision !== 3 &&
    (s.tool === "motor-specification" || s.tool === "bolted-joint")
  );
}

// Suppress the old inferred p6 result in comparisons without rewriting stored history.
function disputedFit(s: Snapshot) {
  if (s.tool !== "fit-tolerances") return false;
  const query = new URLSearchParams(s.query);
  const d = Number(query.get("d")?.replace(",", "."));
  return query.get("fit") === "H7/p6" && query.get("mode") !== "clearance" && d > 0 && d <= 3;
}

// Old versions silently supplied Ø25 and H7 when those query fields were absent.
function unconfirmedMeasurement(s: Snapshot) {
  if (s.tool !== "measurement") return false;
  const query = new URLSearchParams(s.query);
  const number = (key: string) => parseDimension(query.get(key) ?? "");
  return (
    query.has("assumed") ||
    query.getAll("d").length !== 1 ||
    query.getAll("mode").length !== 1 ||
    !drawingLimits(query.get("mode") ?? "", number("d"), number("lower"), number("upper"))
  );
}

function readProjects(): Snapshot[] {
  const data = JSON.parse(localStorage.getItem(key) ?? "[]");
  const lines = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === "string");
  if (
    !Array.isArray(data) ||
    !data.every(
      (s) =>
        s &&
        typeof s.tool === "string" &&
        typeof s.project === "string" &&
        Number.isFinite(s.time) &&
        (s.locale === "nl" || s.locale === "en") &&
        typeof s.query === "string" &&
        lines(s.inputs) &&
        lines(s.results),
    )
  )
    throw new Error("Unrecognised project data");
  return data;
}

// Keep historical values in the original language and precision. Reopening uses
// the calculator's normal share parameters and recalculates with today's model.
function capture(tool: Tool, project: string, locale: Snapshot["locale"]): Snapshot | null {
  const root = document.querySelector<HTMLElement>(".calc-workbench");
  if (!root || root.querySelector('[aria-invalid="true"], [role=alert]')) return null;
  const inputs: string[] = [];
  for (const control of root.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
    "input:not([type=hidden]),select",
  )) {
    const label = control.labels?.[0]?.cloneNode(true) as HTMLElement | undefined;
    label?.querySelectorAll("input, select, svg, button").forEach((node) => node.remove());
    if (tool.id === "units") label?.querySelector(".relative")?.remove();
    const name =
      control.getAttribute("aria-label") ||
      (label &&
        Array.from(label.childNodes, (node) => node.textContent?.trim())
          .filter(Boolean)
          .join(" ")) ||
      control.id;
    const value =
      control instanceof HTMLSelectElement
        ? control.selectedOptions[0]?.textContent
        : control.type === "checkbox" || control.type === "radio"
          ? control.checked
            ? "✓"
            : "−"
          : control.value;
    inputs.push([name, value || "—"].filter(Boolean).join(" · "));
  }
  for (const option of root.querySelectorAll<HTMLElement>(
    "button[aria-pressed=true], [aria-selected=true][role=tab]",
  )) {
    if (option.innerText) inputs.unshift(option.innerText);
  }
  const results: string[] = [];
  for (const el of root.querySelectorAll<HTMLElement>(
    "dd, .result-number, output, [aria-live=polite], [data-report-result]",
  )) {
    if (
      !el.getClientRects().length ||
      el.querySelector("dd, .result-number, output, [aria-live=polite], [data-report-result]")
    )
      continue;
    const label =
      el.tagName === "DD"
        ? el.parentElement?.querySelector("dt")?.textContent
        : el.matches(".result-number")
          ? el.previousElementSibling?.textContent
          : null;
    const text = el.innerText.trim();
    if (text && !el.querySelector(":scope > p:only-child"))
      results.push([label, text].filter(Boolean).join(" · "));
  }
  // The converter intentionally uses editable fields on both sides.
  if (tool.id === "units") {
    const pair = Array.from(root.querySelectorAll<HTMLInputElement>("input"), (node) =>
      [node.value, node.nextElementSibling?.textContent].join(" "),
    );
    if (pair.length === 2 && pair.every((s) => /^[^ ]+ .+/.test(s))) results.push(pair.join(" = "));
  }
  if (!results.length) return null;
  return {
    revision: 3,
    tool: tool.id,
    project: project.trim(),
    locale,
    time: Date.now(),
    query: location.search,
    inputs,
    results,
  };
}

export function CalculationProject({ tool, children }: { tool: Tool; children: ReactNode }) {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Snapshot[]>([]);
  const [project, setProject] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [notice, setNotice] = useState("");
  const [report, setReport] = useState<Snapshot | null>(null);
  const stamp = (time: number) =>
    new Date(time).toLocaleString(locale === "nl" ? "nl-NL" : "en-GB");
  const unavailable = t(
    "Lokale opslag niet beschikbaar. Controleer de browserinstellingen.",
    "Local storage unavailable. Check your browser settings.",
  );
  const invalid = t(
    "Wacht tot de tool is geladen en controleer de invoer.",
    "Wait for the tool to load and check your inputs.",
  );
  const active = selected
    .map((time) => items.find((s) => s.time === time))
    .filter((s): s is Snapshot => !!s);
  function refresh() {
    try {
      const current = readProjects();
      setItems(current);
      setNotice("");
      return current;
    } catch {
      setNotice(unavailable);
      return null;
    }
  }
  function change(remove?: number) {
    const current = refresh();
    if (!current) return;
    const next = current.filter((s) => s.time !== remove);
    if (remove === undefined) {
      const snapshot = capture(tool, project, locale);
      if (!snapshot) {
        setNotice(invalid);
        return;
      }
      next.unshift(snapshot);
    }
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setItems(next);
      setSelected(
        next
          .filter((s) => s.tool === tool.id && s.project === project.trim())
          .slice(0, 2)
          .map((s) => s.time),
      );
      setNotice(
        remove === undefined
          ? t("Lokaal opgeslagen.", "Saved locally.")
          : t("Verwijderd.", "Removed."),
      );
    } catch {
      setNotice(unavailable);
    }
  }
  function print() {
    const snapshot = capture(tool, project, locale);
    if (!snapshot) {
      setNotice(invalid);
      return;
    }
    flushSync(() => setReport(snapshot));
    try {
      window.print();
    } finally {
      setReport(null);
    }
  }
  return (
    <>
      <div className="tool-toolbar">
        <div className="project-actions">
          <button
            type="button"
            aria-expanded={open}
            aria-controls="calc-project"
            onClick={() => {
              if (!open) refresh();
              setOpen(!open);
            }}
          >
            <FolderOpen size={16} aria-hidden />
            {t("Project & vergelijken", "Project & compare")}
          </button>
          <button type="button" onClick={print}>
            <Printer size={16} aria-hidden />
            {t("Rapport / PDF", "Report / PDF")}
          </button>
        </div>
        {children}
      </div>
      <div hidden={!open} className="calc-project" id="calc-project">
        {open && (
          <>
            <p>
              {t(
                "Alleen in deze browser. Heropenen berekent opnieuw met de gedeelde invoer. Kies twee versies van deze tool om te vergelijken.",
                "Stored only in this browser. Reopening recalculates from shared inputs. Select two versions of this tool to compare.",
              )}
            </p>
            <div className="project-actions">
              <label>
                {t("Projectnaam", "Project name")}{" "}
                <input
                  list="project-names"
                  maxLength={70}
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                />
              </label>
              <datalist id="project-names">
                {[...new Set(items.map((s) => s.project))].filter(Boolean).map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
              <button type="button" onClick={() => change()}>
                {t("Versie opslaan", "Save version")}
              </button>
            </div>
            <div className="project-list">
              {items.map((s) => {
                const savedTool = TOOLS.find((x) => x.id === s.tool);
                return (
                  <div key={s.time} className="project-row">
                    <label>
                      {s.tool === tool.id && (
                        <input
                          type="checkbox"
                          checked={selected.includes(s.time)}
                          onChange={(e) =>
                            setSelected(
                              e.target.checked
                                ? [...selected.slice(-1), s.time]
                                : selected.filter((time) => time !== s.time),
                            )
                          }
                        />
                      )}
                      {s.project || t("Naamloos", "Untitled")} ·{" "}
                      {savedTool?.title[locale] ?? s.tool} · {stamp(s.time)}
                    </label>
                    {savedTool && (
                      <a
                        href={
                          (locale === "en" ? "/en" : "") +
                          toolHref(savedTool) +
                          "?" +
                          new URLSearchParams(s.query).toString()
                        }
                      >
                        {t("Heropenen", "Reopen")} ↗
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(t("Deze versie verwijderen?", "Remove this version?")))
                          change(s.time);
                      }}
                    >
                      {t("Verwijder", "Remove")}
                    </button>
                  </div>
                );
              })}
            </div>
            {active.length > 0 && (
              <div className="project-compare">
                {active.map((s) => (
                  <div key={s.time}>
                    <strong>
                      {s.project || t("Naamloos", "Untitled")} · {stamp(s.time)} ·{" "}
                      {s.locale.toUpperCase()}
                    </strong>
                    <div lang={s.locale}>
                      {needsRecheck(s) && (
                        <p lang={locale}>
                          {t(
                            "Oudere berekening. Heropen de versie en controleer de invoer en uitkomsten vóór gebruik.",
                            "Older calculation. Reopen this version and check the inputs and results before use.",
                          )}
                        </p>
                      )}
                      {unconfirmedMeasurement(s) ? (
                        <p lang={locale}>
                          {t(
                            "Oude maatcontrole geblokkeerd. Heropen en bevestig de nominale maat en tolerantie van de tekening.",
                            "Previous check blocked. Reopen and confirm the nominal size and tolerance from the drawing.",
                          )}
                        </p>
                      ) : disputedFit(s) ? (
                        <p lang={locale}>
                          {t(
                            "Oude p6-uitkomst geblokkeerd. Controleer de maat in ISO 286-2.",
                            "Previous p6 result blocked. Check the limits in ISO 286-2.",
                          )}
                        </p>
                      ) : (
                        s.results.map((r, i) => (
                          <div key={i} className="project-result">
                            {r}
                          </div>
                        ))
                      )}
                      {s.inputs.map((v, i) => (
                        <div key={i}>{v}</div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
      {notice && (
        <p className="project-notice" role="status">
          {notice}
        </p>
      )}
      {report && (
        <div className="project-report">
          <strong>
            Mechify · {report.project} · {stamp(report.time)}
          </strong>
          <p>
            <b>{t("Invoer", "Inputs")}</b> · {report.inputs.join("  /  ")}
          </p>
          <p>
            <b>{t("Uitkomsten", "Results")}</b> · {report.results.join("  /  ")}
          </p>
        </div>
      )}
    </>
  );
}
