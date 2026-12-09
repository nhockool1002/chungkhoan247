import { ExternalLink } from "lucide-react";
import { NewsItem } from "@/types/stock";

export function NewsSection({ items }: { items: NewsItem[] }) {
  return (
    <section aria-labelledby="news-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="news-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Tin tức chứng khoán
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Trích dẫn nhanh (dữ liệu mẫu)</p>
      </div>

      <ul className="flex flex-col gap-2">
        {items.map((n) => (
          <li
            key={n.id}
            className="rounded-lg border border-slate-200 bg-white p-3 transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500"
          >
            <a
              href={n.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex cursor-pointer items-start justify-between gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
            >
              <div>
                <p className="font-medium text-slate-900 group-hover:text-indigo-700 dark:text-slate-100 dark:group-hover:text-indigo-400">
                  {n.title}
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{n.summary}</p>
                <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                  {n.source} · {new Date(n.publishedAt).toLocaleString("vi-VN")}
                </p>
              </div>
              <ExternalLink
                size={16}
                className="mt-1 shrink-0 text-slate-400 group-hover:text-indigo-600 dark:text-slate-500 dark:group-hover:text-indigo-400"
                aria-hidden="true"
              />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
