import { tx, useLocale } from "@/lib/i18n/locale";

type FeedbackLinkProps = {
  tool?: { title: string; path: string };
};

export function FeedbackLink({ tool }: FeedbackLinkProps) {
  const { locale } = useLocale();
  const subject = tool ? `Mechify feedback: ${tool.title}` : "Mechify feedback";
  // Include only the known tool route, never the URL's calculation parameters.
  const body = tool
    ? `${tx(locale, "Wat kunnen we verbeteren?", "What could we improve?")}\r\n\r\n\r\n${tx(locale, "Toolpagina", "Tool page")}: https://www.mechify.nl${locale === "en" ? "/en" : ""}${tool.path}`
    : tx(
        locale,
        "Welke tool mis je, of wat kunnen we verbeteren?",
        "Which tool is missing, or what could we improve?",
      );
  const href = `mailto:support@mechify.nl?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <a className="text-link" href={href}>
      {tool
        ? tx(locale, "Feedback over deze tool (e-mail)", "Feedback on this tool (email)")
        : tx(locale, "Geef feedback (e-mail)", "Give feedback (email)")}
    </a>
  );
}
