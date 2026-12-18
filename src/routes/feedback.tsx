import { useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { PageShell, PageWrap } from "@/components/layout/page-shell";
import { tx, useLocale } from "@/lib/i18n/locale";
import { TOOLS } from "@/lib/tools";
import { useDocumentMeta } from "@/lib/use-document-meta";

export function Feedback() {
  const { locale } = useLocale();
  const { search } = useLocation();
  const toolId = new URLSearchParams(search).get("tool");
  const tool = TOOLS.find(({ id }) => id === toolId);
  const title = "Feedback";
  const intro = tx(
    locale,
    "Klopt er iets niet, of mis je een tool? Laat het ons weten.",
    "Found something wrong, or missing a tool? Let us know.",
  );
  useDocumentMeta(title, intro);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error" | "limited">("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending" || state === "sent") return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setState("sending");
    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.get("name"),
          description: values.get("description"),
          website: values.get("website"),
          tool: tool?.id ?? null,
        }),
      });
      if (response.status === 429) return setState("limited");
      const result = await response.json();
      if (!response.ok || result.ok !== true) return setState("error");
      form.reset();
      setState("sent");
    } catch {
      setState("error");
    }
  }

  return (
    <PageShell>
      <PageWrap>
        <div className="mx-auto max-w-xl">
          <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">{title}</h1>
          <p className="mt-4 leading-relaxed text-muted">{intro}</p>
          {tool ? (
            <p className="mt-5 rounded-lg border border-border-strong bg-surface px-4 py-3 text-ink">
              {tx(locale, "Feedback over", "Feedback about")}: <strong>{tool.title[locale]}</strong>
            </p>
          ) : null}
          {state === "sent" ? (
            <p role="status" className="mt-6 rounded-lg border border-accent p-4 text-ink">
              {tx(
                locale,
                "Bedankt! Je feedback is ontvangen.",
                "Thanks! Your feedback was received.",
              )}
            </p>
          ) : (
            <form className="mt-7 space-y-5" onSubmit={submit}>
              <label className="block text-ink">
                {tx(locale, "Naam (optioneel)", "Name (optional)")}
                <input
                  name="name"
                  autoComplete="name"
                  maxLength={100}
                  className="mt-2 block w-full rounded-lg border border-border-strong bg-surface px-3 py-3 text-ink"
                />
              </label>
              <label className="block text-ink">
                {tx(locale, "Beschrijving", "Description")}
                <textarea
                  name="description"
                  required
                  minLength={5}
                  maxLength={4000}
                  rows={6}
                  className="mt-2 block w-full rounded-lg border border-border-strong bg-surface px-3 py-3 text-ink"
                />
              </label>
              <div hidden>
                <label>
                  Website
                  <input name="website" tabIndex={-1} autoComplete="off" />
                </label>
              </div>
              <p className="text-sm leading-relaxed text-muted">
                {tx(
                  locale,
                  "We gebruiken inzendingen om Mechify te verbeteren en sturen geen persoonlijke reactie. Deel geen vertrouwelijke projectgegevens.",
                  "We use submissions to improve Mechify and do not send individual replies. Please do not include confidential project information.",
                )}
              </p>
              <button
                type="submit"
                disabled={state === "sending"}
                className="rounded-lg bg-accent px-5 py-3 font-semibold text-accent-ink disabled:opacity-70"
              >
                {state === "sending"
                  ? tx(locale, "Versturen…", "Sending…")
                  : tx(locale, "Verstuur feedback", "Send feedback")}
              </button>
              {state === "error" ? (
                <p role="alert" className="text-negative">
                  {tx(
                    locale,
                    "Versturen is niet gelukt. Probeer het opnieuw of mail naar ",
                    "Could not send. Try again or email ",
                  )}
                  <a className="underline" href="mailto:support@mechify.nl">
                    support@mechify.nl
                  </a>
                  .
                </p>
              ) : null}
              {state === "limited" ? (
                <p role="alert" className="text-negative">
                  {tx(
                    locale,
                    "Te veel inzendingen. Probeer het over enkele minuten opnieuw.",
                    "Too many submissions. Please try again in a few minutes.",
                  )}
                </p>
              ) : null}
            </form>
          )}
        </div>
      </PageWrap>
    </PageShell>
  );
}
