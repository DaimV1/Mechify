import { Link } from "react-router-dom";
import { tx, useLocale } from "@/lib/i18n/locale";

export function FeedbackLink({ toolId }: { toolId?: string }) {
  const { locale } = useLocale();
  return (
    <Link
      className="text-link"
      to={toolId ? "/feedback?tool=" + encodeURIComponent(toolId) : "/feedback"}
    >
      {toolId
        ? tx(locale, "Feedback over deze tool", "Feedback on this tool")
        : tx(locale, "Feedback", "Feedback")}
    </Link>
  );
}
