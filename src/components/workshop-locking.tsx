import { useLocale } from "@/lib/i18n/locale-context";
import { useWorkshopState } from "@/lib/workshop-session";
import { eligibleProduct, environments, lockingTasks } from "@/lib/workshop-locking";
import "./workshop-lookup.css";
import "./workshop-locking.css";

export function WorkshopLocking() {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const [selection, setSelection] = useWorkshopState("locking", {
    id: "",
    environment: "",
    match: "",
  });
  const { id, environment, match } = selection;
  const task = lockingTasks.find((item) => item.id === id);
  const scope = environments.find((item) => item.id === environment);
  const product = eligibleProduct(id, environment, match);
  const placeholder = t("Kies…", "Select…");
  return (
    <div className="workshop-lookup workshop-lookup--compact workshop-locking">
      <div className="workshop-lookup__panel">
        <div className="workshop-check-inputs">
          <div className="workshop-lookup__field">
            <label htmlFor="locking-task">{t("Wat ga je doen?", "What are you doing?")}</label>
            <select
              id="locking-task"
              value={id}
              onChange={(event) =>
                setSelection({ id: event.target.value, environment: "", match: "" })
              }
            >
              <option value="">{placeholder}</option>
              {lockingTasks.map((item) => (
                <option value={item.id} key={item.id}>
                  {t(...item.label)}
                </option>
              ))}
            </select>
          </div>
          {task && (
            <div className="workshop-lookup__field">
              <label htmlFor="locking-environment">{t("Toepassing", "Application")}</label>
              <select
                id="locking-environment"
                value={environment}
                onChange={(event) =>
                  setSelection({ ...selection, environment: event.target.value, match: "" })
                }
              >
                <option value="">{placeholder}</option>
                {environments.map((item) => (
                  <option value={item.id} key={item.id}>
                    {t(...item.label)}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        {task && scope && (
          <div className="workshop-check-result" role="status" aria-atomic="true">
            <p>{t(...scope.note)}</p>
          </div>
        )}
        {task && environment === "normal" && (
          <fieldset>
            <legend>{t("Klopt dit allemaal?", "Does all of this apply?")}</legend>
            <p>{t(...task.condition)}</p>
            <div className="workshop-lookup__choices workshop-lookup__fits">
              <button
                type="button"
                aria-pressed={match === "yes"}
                onClick={() => setSelection({ ...selection, match: "yes" })}
              >
                {t("Ja", "Yes")}
              </button>
              <button
                type="button"
                aria-pressed={match === "no"}
                onClick={() => setSelection({ ...selection, match: "no" })}
              >
                {t("Nee of onzeker", "No or unsure")}
              </button>
            </div>
          </fieldset>
        )}
        <div role="status" aria-atomic="true">
          {task && match === "no" && (
            <p className="workshop-lookup__error">{t(...task.fallback)}</p>
          )}
          {product && (
            <div className="workshop-locking-answer">
              <p>
                {t("Mogelijke keuze", "Candidate")} · {t(...product.use)}
              </p>
              <strong>{product.product}</strong>
              <p>{t(...product.prepare)}</p>
              <p className="workshop-locking-caution">{t(...product.caution)}</p>
              <a href={product.source} target="_blank" rel="noopener noreferrer">
                {t("Controleer het fabrikantvoorschrift", "Check manufacturer instructions")} ↗
              </a>
              {product.detail && (
                <div>
                  <a href={product.detail.url} target="_blank" rel="noopener noreferrer">
                    {t(...product.detail.label)} ↗
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
