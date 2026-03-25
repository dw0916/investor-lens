"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/use-lang";

export function Nav() {
  const pathname = usePathname();
  const { lang, setLang } = useLang();

  return (
    <header className="sticky top-0 z-50 h-14 border-b border-gray-100 bg-white/80 backdrop-blur-md sm:h-16">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold text-gray-900">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 sm:h-7 sm:w-7">
            <TrendingUp className="h-3.5 w-3.5 text-white sm:h-4 sm:w-4" />
          </div>
          <span className="text-sm tracking-tight">InvestorLens</span>
        </Link>

        <nav className="flex items-center gap-0.5 sm:gap-1">
          {[
            { href: "/search", label: lang === "ko" ? "투자자 검색" : "Search" },
            { href: "/email",  label: lang === "ko" ? "이메일 생성" : "Email" },
          ].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3.5 sm:text-sm",
                pathname === l.href
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              {l.label}
            </Link>
          ))}

          {/* Language toggle */}
          <div className="ml-2 flex items-center gap-0.5 rounded-lg border border-gray-200 bg-white p-0.5 sm:ml-3">
            {(["en", "ko"] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                className={cn(
                  "rounded-md px-2 py-1 text-xs font-medium transition-all",
                  lang === l ? "bg-indigo-600 text-white shadow-sm" : "text-gray-500 hover:text-gray-700"
                )}
              >
                {l === "en" ? "EN" : "한"}
              </button>
            ))}
          </div>
        </nav>
      </div>
    </header>
  );
}
