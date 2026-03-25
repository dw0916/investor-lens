"use client";

export function Footer() {
  return (
    <footer className="border-t border-gray-100 bg-white py-4 text-center text-xs text-gray-400">
      <span suppressHydrationWarning>
        © {new Date().getFullYear()} ideapartners Inc. (주식회사 아이디어파트너스). All rights reserved.
      </span>
    </footer>
  );
}
