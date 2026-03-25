"use client";

import Link from "next/link";
import { ArrowRight, Search, Mail, Shield } from "lucide-react";
import { useLang } from "@/lib/use-lang";

const T = {
  en: {
    badge: "AI-Powered Investor Intelligence",
    h1a: "Verify investors.",
    h1b: "Write emails that close.",
    sub: "AI-powered investor due diligence and professional email generation — built for founders and business development teams.",
    cta1: "Search Investors",
    cta2: "Generate Email",
    f1t: "Investor Intelligence",
    f1d: "Instantly summarize any investor's activity, thesis, and risk profile from public data.",
    f2t: "Risk Assessment",
    f2d: "Understand portfolio concentration, stage preference, and potential red flags at a glance.",
    f3t: "Email Copilot",
    f3d: "Generate personalized outreach emails with real-time streaming, tuned to each investor.",
  },
  ko: {
    badge: "AI 기반 투자자 인텔리전스",
    h1a: "투자자를 검증하세요.",
    h1b: "계약을 이끄는 이메일을 작성하세요.",
    sub: "AI 기반 투자자 실사 및 전문 이메일 생성 — 창업자와 사업개발 팀을 위해 설계되었습니다.",
    cta1: "투자자 검색",
    cta2: "이메일 생성",
    f1t: "투자자 인텔리전스",
    f1d: "어떤 투자자의 최근 활동, 투자 철학, 리스크 프로파일을 즉시 요약합니다.",
    f2t: "리스크 평가",
    f2d: "포트폴리오 집중도, 선호 단계, 잠재적 위험 신호를 한눈에 파악합니다.",
    f3t: "이메일 코파일럿",
    f3d: "각 투자자에 맞춘 개인화된 아웃리치 이메일을 실시간 스트리밍으로 생성합니다.",
  },
};

export default function Home() {
  const { lang } = useLang();
  const t = T[lang];

  return (
    <div className="flex flex-col items-center justify-center px-6 py-24 text-center">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
        {t.badge}
      </div>

      <h1 className="mt-4 max-w-3xl text-5xl font-semibold tracking-tight text-gray-900">
        {t.h1a}
        <br />
        <span className="text-indigo-600">{t.h1b}</span>
      </h1>

      <p className="mt-5 max-w-xl text-lg text-gray-500">{t.sub}</p>

      <div className="mt-8 flex items-center gap-3">
        <Link
          href="/search"
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-indigo-700 hover:shadow-md"
        >
          {t.cta1} <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/email"
          className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition-all hover:bg-gray-50"
        >
          {t.cta2} <Mail className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-20 grid max-w-4xl grid-cols-3 gap-4 text-left">
        {[
          { icon: Search, title: t.f1t, desc: t.f1d },
          { icon: Shield, title: t.f2t, desc: t.f2d },
          { icon: Mail,   title: t.f3t, desc: t.f3d },
        ].map(({ icon: Icon, title, desc }) => (
          <div
            key={title}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
          >
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50">
              <Icon className="h-4 w-4 text-indigo-600" />
            </div>
            <h3 className="mb-1.5 text-sm font-semibold text-gray-900">{title}</h3>
            <p className="text-sm leading-relaxed text-gray-500">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
