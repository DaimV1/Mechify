import { Link } from "react-router-dom";
import { ArrowRight, BookOpen } from "lucide-react";
import { tx, useLocale } from "@/lib/i18n/locale";
import { articles } from "@/lib/articles";
import { nextSteps } from "@/lib/next-steps";
import { TOOLS, toolHref } from "@/lib/tools";

export function NextSteps({ id }: { id: string }) {
  const { locale } = useLocale();
  const step = nextSteps[id];
  const tool = TOOLS.find((t) => t.id === step?.tool && t.status === "live");
  const guide = articles.find((a) => a.slug === step?.guide);
  if (!tool || !guide) return null;
  const title = tx(locale, "Volgende stap", "Next step");
  const row =
    "flex min-w-0 items-center gap-3 py-4 [overflow-wrap:anywhere] hover:text-accent focus-visible:outline-2 focus-visible:outline-accent";
  return (
    <nav
      aria-label={title}
      className="mt-8 grid border-y border-border sm:grid-cols-2 sm:gap-8 print:hidden"
    >
      <Link to={toolHref(tool)} className={row}>
        <span className="flex-1">
          <span className="mono block text-xs uppercase tracking-wider text-accent">{title}</span>
          <strong className="my-1 block">{tool.title[locale]}</strong>
          <span className="block text-sm text-muted">{step[locale]}</span>
        </span>
        <ArrowRight size={18} className="shrink-0 text-accent" aria-hidden />
      </Link>
      <Link to={"/topics/" + guide.slug} className={row + " border-t border-border sm:border-t-0"}>
        <span className="flex-1">
          <span className="mono block text-xs uppercase tracking-wider text-accent">
            {tx(locale, "Verder lezen", "Further reading")}
          </span>
          <strong className="my-1 block">{guide.title[locale]}</strong>
        </span>
        <BookOpen size={18} className="shrink-0 text-accent" aria-hidden />
      </Link>
    </nav>
  );
}
