"use client";

import { useState, useRef } from "react";
import {
  Search, Loader2, TrendingUp, MapPin, Globe, ExternalLink,
  AlertTriangle, CheckCircle, Activity, Wifi,
} from "lucide-react";
import type { InvestorSummary } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useLang } from "@/lib/use-lang";

const QUICK_SEARCHES = ["Marc Andreessen", "Masayoshi Son", "Paul Graham", "Sequoia Capital"];

const T = {
  en: {
    title: "Investor Intelligence",
    subtitle: "Search any investor or fund — AI summarizes with real-time Google data",
    placeholder: "Search investor name, fund, or firm…",
    searchBtn: "Search",
    recentActivity: "Recent Activity",
    investmentStyle: "Investment Style",
    riskProfile: "Risk Profile",
    stages: "Stages", sectors: "Sectors", ticket: "Ticket",
    errorMsg: "Failed to fetch data. Please try again.",
    sourceLabel: "AI summary via Google Search grounding",
  },
  ko: {
    title: "투자자 인텔리전스",
    subtitle: "투자자·펀드·회사 검색 — AI가 Google 실시간 데이터로 요약합니다",
    placeholder: "투자자 이름, 펀드, 회사 검색…",
    searchBtn: "검색",
    recentActivity: "최근 활동",
    investmentStyle: "투자 성향",
    riskProfile: "리스크 프로필",
    stages: "단계", sectors: "섹터", ticket: "투자 규모",
    errorMsg: "데이터를 불러오지 못했습니다. 다시 시도해 주세요.",
    sourceLabel: "Google 실시간 검색 기반 AI 요약",
  },
};

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<InvestorSummary | null>(null);
  const [error, setError] = useState("");
  const { lang } = useLang();
  const t = T[lang];
  const inputRef = useRef<HTMLInputElement>(null);

  const riskColor: Record<string, string> = {
    Low: "text-emerald-700 bg-emerald-50 border-emerald-200",
    Medium: "text-amber-700 bg-amber-50 border-amber-200",
    High: "text-red-700 bg-red-50 border-red-200",
  };

  async function doSearch(q: string) {
    const query = q.trim();
    if (!query || loading) return;
    setLoading(true); setError(""); setResult(null);
    try {
      const res = await fetch("/api/investor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, lang }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "failed");
      setResult(data);
    } catch {
      setError(t.errorMsg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 text-center">
        <h1 className="mb-2 text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl">{t.title}</h1>
        <p className="text-sm text-gray-500">{t.subtitle}</p>
      </div>

      {/* Search bar */}
      <div className="relative mb-3">
        <div className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center sm:left-4">
          {loading
            ? <Loader2 className="h-4 w-4 animate-spin text-indigo-500 sm:h-5 sm:w-5" />
            : <Search className="h-4 w-4 text-gray-400 sm:h-5 sm:w-5" />}
        </div>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") doSearch(query); }}
          placeholder={t.placeholder}
          className="w-full rounded-2xl border border-gray-200 bg-white py-3.5 pl-10 pr-24 text-sm shadow-sm outline-none transition-all placeholder:text-gray-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 sm:py-4 sm:pl-12 sm:pr-32 sm:text-base"
        />
        <button
          type="button"
          onClick={() => doSearch(query)}
          disabled={loading}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white transition-all hover:bg-indigo-700 disabled:opacity-50 sm:px-4 sm:py-2 sm:text-sm"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : t.searchBtn}
        </button>
      </div>

      {/* Quick searches */}
      <div className="mb-8 flex flex-wrap gap-1.5 justify-center sm:gap-2">
        {QUICK_SEARCHES.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => { setQuery(name); doSearch(name); }}
            className="rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-600 transition-colors hover:border-indigo-300 hover:text-indigo-600"
          >
            {name}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      {/* Skeleton */}
      {loading && (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-3 h-4 w-1/3 rounded-full bg-gray-100" />
              <div className="space-y-2">
                <div className="h-3 w-full rounded-full bg-gray-100" />
                <div className="h-3 w-4/5 rounded-full bg-gray-100" />
              </div>
            </div>
          ))}
        </div>
      )}

      {result && !loading && (
        <div className="space-y-3">
          {/* Header card */}
          <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-3 flex items-center gap-1.5 text-xs text-emerald-600">
              <Wifi className="h-3 w-3" />{t.sourceLabel}
            </div>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold text-gray-900 sm:text-xl">{result.name}</h2>
                <p className="mt-0.5 text-sm text-gray-500">{result.title}</p>
                <p className="text-sm font-medium text-indigo-600">{result.firm}</p>
              </div>
              <div className="flex flex-shrink-0 flex-col items-end gap-1.5">
                {result.location && (
                  <div className="flex items-center gap-1 text-xs text-gray-500">
                    <MapPin className="h-3 w-3" /><span className="hidden sm:inline">{result.location}</span>
                  </div>
                )}
                <div className="flex gap-1.5">
                  {result.linkedIn && (
                    <a href={result.linkedIn} target="_blank" rel="noreferrer" className="text-gray-400 hover:text-indigo-600">
                      <Globe className="h-4 w-4" />
                    </a>
                  )}
                  {result.twitter && (
                    <a href={result.twitter} target="_blank" rel="noreferrer" className="text-gray-400 hover:text-indigo-600">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>
            </div>
            {result.notableInvestments?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {result.notableInvestments.map((inv) => (
                  <span key={inv} className="rounded-full border border-gray-200 px-2 py-0.5 text-xs font-medium text-gray-600">{inv}</span>
                ))}
              </div>
            )}
          </div>

          {/* 3 cards — stacked on mobile, 3-col on desktop */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {/* Recent Activity */}
            <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:col-span-2 lg:col-span-1">
              <div className="mb-3 flex items-center gap-2">
                <Activity className="h-4 w-4 text-indigo-500" />
                <h3 className="text-sm font-semibold text-gray-900">{t.recentActivity}</h3>
              </div>
              <div className="space-y-3">
                {result.recentActivities?.slice(0, 4).map((act, i) => (
                  <div key={i} className="flex gap-2.5">
                    <div className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-indigo-400" />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-medium text-gray-600">{act.type}</span>
                        <span className="text-xs text-gray-400">{act.date}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-gray-600">{act.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Investment Style */}
            <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-indigo-500" />
                <h3 className="text-sm font-semibold text-gray-900">{t.investmentStyle}</h3>
              </div>
              <div className="space-y-2.5">
                <p className="text-xs italic text-gray-500">"{result.investmentStyle?.thesis}"</p>
                <div>
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-400">{t.stages}</p>
                  <div className="flex flex-wrap gap-1">
                    {result.investmentStyle?.stages?.map((s) => (
                      <span key={s} className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs text-indigo-700">{s}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-400">{t.sectors}</p>
                  <div className="flex flex-wrap gap-1">
                    {result.investmentStyle?.sectors?.map((s) => (
                      <span key={s} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700">{s}</span>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-gray-500"><span className="font-medium">{t.ticket}:</span> {result.investmentStyle?.avgTicketSize}</p>
              </div>
            </div>

            {/* Risk Profile */}
            <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-indigo-500" />
                <h3 className="text-sm font-semibold text-gray-900">{t.riskProfile}</h3>
              </div>
              <div className="mb-3 flex items-center gap-3">
                <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-semibold", riskColor[result.riskProfile?.level ?? "Medium"])}>
                  {result.riskProfile?.level} Risk
                </span>
                <span className="text-2xl font-bold text-gray-900">{result.riskProfile?.score}</span>
                <span className="text-xs text-gray-400">/100</span>
              </div>
              <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-gray-100">
                <div className="h-full rounded-full bg-indigo-500 transition-all duration-700" style={{ width: `${result.riskProfile?.score ?? 0}%` }} />
              </div>
              <div className="space-y-1.5">
                {result.riskProfile?.factors?.slice(0, 2).map((f, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-xs text-gray-500">
                    <AlertTriangle className="mt-0.5 h-3 w-3 flex-shrink-0 text-amber-500" />{f}
                  </div>
                ))}
                {result.riskProfile?.positives?.slice(0, 2).map((p, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-xs text-gray-500">
                    <CheckCircle className="mt-0.5 h-3 w-3 flex-shrink-0 text-emerald-500" />{p}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
