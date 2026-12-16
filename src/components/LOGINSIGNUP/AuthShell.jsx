"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Menu,
  Trophy,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";

const LOGO = "/assets/logo/cpccu.png";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Events", href: "/event" },
  { label: "Certificates", href: "/certificate" },
  { label: "About", href: "/history" },
];

const FEATURE_CARDS = [
  { label: "Contests", icon: Trophy },
  { label: "Community", icon: Users },
  { label: "Certificates", icon: Award },
];

const EASE_OUT = [0.22, 1, 0.36, 1];

function Brand() {
  return (
    <Link
      href="/"
      className="group flex items-center gap-3.5 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] focus-visible:ring-offset-2"
    >
      <img
        src={LOGO}
        alt="CPCCU logo"
        width={56}
        height={56}
        className="h-12 w-12 shrink-0 rounded-full object-contain transition-transform duration-300 group-hover:scale-105 md:h-14 md:w-14"
      />
      <span className="flex flex-col leading-tight">
        <span className="text-xl font-extrabold tracking-wide text-[#0F172A] md:text-2xl">
          CPCCU
        </span>
        <span className="text-xs font-medium text-slate-500 md:text-sm">
          Competitive Programming Camp
        </span>
      </span>
    </Link>
  );
}

function NavLoginButton({ className = "", onClick }) {
  return (
    <Link
      href="/login"
      onClick={onClick}
      className={`group relative inline-flex min-h-[46px] items-center justify-center gap-2 overflow-hidden rounded-full bg-[#0B63F6] px-7 py-2.5 text-[15px] font-semibold text-white shadow-md shadow-[#0B63F6]/25 transition-all hover:bg-[#0952D0] hover:shadow-lg hover:shadow-[#0B63F6]/30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0B63F6]/30 active:scale-[0.98] ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
      />
      <span className="relative">Login</span>
      <ArrowRight
        aria-hidden="true"
        className="relative h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
        strokeWidth={2.2}
      />
    </Link>
  );
}

function HeroHeadline({ className = "", showUnderline = true }) {
  return (
    <h1
      className={`font-extrabold tracking-tight leading-[1.15] text-[#0F172A] ${className}`}
    >
      Build Your <span className="inline md:block">Programming</span>{" "}
      <span className="inline md:block">
        Journey{" "}
        <span className="whitespace-nowrap font-extrabold text-[#0B63F6]">
          with{" "}
          <span className="relative inline-block">
            CPCCU
            {showUnderline && (
              <svg
                aria-hidden="true"
                viewBox="0 0 180 14"
                preserveAspectRatio="none"
                className="pointer-events-none absolute -bottom-2 left-0 h-3 w-full text-[#0B63F6]"
                fill="none"
              >
                <motion.path
                  d="M2 10.5C48 3.5 118 2 178 8.5"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.7, delay: 0.25, ease: EASE_OUT }}
                />
              </svg>
            )}
          </span>
        </span>
      </span>
    </h1>
  );
}

export default function AuthShell({ activeTab, children }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    const onPointerDown = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuOpen]);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="relative min-h-screen w-full overflow-x-hidden bg-[#eaf2fe] font-sans text-[#0F172A] antialiased md:bg-[url('/assets/auth/hero-bg-desktop.webp')] md:bg-cover md:bg-center md:bg-no-repeat"
        style={{
          fontFamily:
            'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}
      >
        {/* Mobile-only top-anchored trophy backdrop so tall forms never zoom/shift the artwork */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-[14vw] z-0 h-[178vw] bg-[url('/assets/auth/hero-mobile.webp')] bg-cover bg-top bg-no-repeat sm:-top-10 sm:h-[720px] md:hidden"
        >
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[#eaf2fe]" />
        </div>

        {/* Top Navigation Bar */}
        <motion.header
          ref={headerRef}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE_OUT }}
          className="relative z-30 w-full"
        >
          <div className="mx-auto flex h-20 max-w-[1720px] items-center justify-between px-4 sm:px-6 md:h-24 md:px-10 lg:px-14 xl:px-16">
            <Brand />

            {/* Desktop Navigation */}
            <nav
              aria-label="Main navigation"
              className="hidden items-center gap-7 md:flex lg:gap-9"
            >
              {NAV_LINKS.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative rounded-lg px-1.5 py-1 text-[15px] font-semibold transition-colors after:absolute after:bottom-0 after:left-1.5 after:right-1.5 after:h-[2px] after:origin-left after:rounded-full after:bg-[#0B63F6] after:transition-transform after:duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] focus-visible:ring-offset-2 lg:text-base ${
                      isActive
                        ? "text-[#0B63F6] after:scale-x-100"
                        : "text-slate-700 after:scale-x-0 hover:text-[#0B63F6] hover:after:scale-x-100"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <NavLoginButton />
            </nav>

            {/* Mobile Hamburger Trigger */}
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="auth-mobile-menu"
              className="inline-flex h-12 w-12 items-center justify-center rounded-xl text-[#0B63F6] transition hover:bg-white/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] md:hidden"
            >
              {menuOpen ? (
                <X aria-hidden="true" className="h-7 w-7" strokeWidth={2.2} />
              ) : (
                <Menu aria-hidden="true" className="h-7 w-7" strokeWidth={2.2} />
              )}
            </button>
          </div>

          {/* Mobile Menu Drawer */}
          <AnimatePresence>
            {menuOpen && (
              <motion.nav
                id="auth-mobile-menu"
                aria-label="Mobile navigation"
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: 0.18, ease: EASE_OUT }}
                className="absolute left-4 right-4 top-[82px] z-40 rounded-2xl border border-[#E2E8F0] bg-white/95 p-3 shadow-xl backdrop-blur-xl md:hidden"
              >
                <ul className="flex flex-col gap-1">
                  {NAV_LINKS.map((link) => {
                    const isActive = pathname === link.href;
                    return (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={() => setMenuOpen(false)}
                          aria-current={isActive ? "page" : undefined}
                          className={`flex min-h-[46px] items-center rounded-xl px-4 text-[15px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] ${
                            isActive
                              ? "bg-blue-50 text-[#0B63F6]"
                              : "text-slate-700 hover:bg-slate-50 hover:text-[#0B63F6]"
                          }`}
                        >
                          {link.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-2 border-t border-slate-100 pt-3">
                  <NavLoginButton
                    className="w-full"
                    onClick={() => setMenuOpen(false)}
                  />
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </motion.header>

        {/* Main Content */}
        <main className="relative z-10 mx-auto flex min-h-[calc(100vh-96px)] max-w-[1720px] flex-col justify-start px-0 pb-10 md:grid md:grid-cols-12 md:items-center md:gap-8 md:px-10 md:pb-8 lg:px-14 xl:px-16">
          {/* Desktop Left Column / Mobile Hero */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_OUT }}
            className="flex w-full flex-col items-center px-5 pt-[106vw] text-center sm:pt-[440px] md:col-span-6 md:items-start md:px-0 md:pt-0 md:text-left lg:col-span-7"
          >
            <div className="max-w-[440px]">
              <HeroHeadline className="text-[1.75rem] sm:text-3xl md:text-4xl lg:text-[2.75rem] xl:text-5xl" />
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.12, ease: EASE_OUT }}
                className="mt-3 text-sm font-medium text-[#475569] sm:text-base md:mt-5 md:text-lg"
              >
                Learn. Compete. Grow. Together.
              </motion.p>

              {/* Feature Cards (Desktop only) */}
              <ul className="mt-7 hidden items-center gap-3.5 md:flex lg:mt-8 lg:gap-4">
                {FEATURE_CARDS.map(({ label, icon: Icon }, idx) => (
                  <motion.li
                    key={label}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.4,
                      delay: 0.18 + idx * 0.08,
                      ease: EASE_OUT,
                    }}
                    whileHover={{ y: -4, scale: 1.04 }}
                    className="group flex h-[84px] w-[100px] cursor-default flex-col items-center justify-center rounded-2xl border border-white/70 bg-gradient-to-br from-white/85 to-white/65 p-3 text-center shadow-[0_8px_24px_-8px_rgba(37,99,235,0.16)] backdrop-blur-md transition-shadow hover:shadow-[0_14px_28px_-10px_rgba(11,99,246,0.28)] lg:h-24 lg:w-28 lg:p-4"
                  >
                    <Icon
                      aria-hidden="true"
                      className="mb-2 h-6 w-6 text-blue-600 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                      strokeWidth={2}
                    />
                    <span className="text-xs font-semibold text-slate-700">
                      {label}
                    </span>
                  </motion.li>
                ))}
              </ul>
            </div>
          </motion.section>

          {/* Right Column / Mobile Auth Card */}
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.1, ease: EASE_OUT }}
            className="mt-6 w-full px-4 md:col-span-6 md:mt-0 md:px-0 lg:col-span-5"
          >
            <section
              aria-label={
                activeTab === "login" ? "Login form" : "Registration form"
              }
              className="mx-auto w-full max-w-[430px] rounded-2xl border border-slate-100 bg-white/95 p-6 shadow-lg backdrop-blur-sm md:ml-auto md:mr-0 md:rounded-3xl md:p-8 md:shadow-xl lg:p-9"
            >
              {/* Top Pill Tab Switcher */}
              <nav
                aria-label="Authentication view"
                className="flex items-center rounded-full bg-[#F1F5F9] p-1"
              >
                <Link
                  href="/login"
                  aria-current={activeTab === "login" ? "page" : undefined}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] focus-visible:ring-offset-2 ${
                    activeTab === "login"
                      ? "bg-[#0B63F6] font-semibold text-white shadow-md"
                      : "font-medium text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <User
                    aria-hidden="true"
                    className="h-4 w-4"
                    strokeWidth={2}
                  />
                  Login
                </Link>
                <Link
                  href="/signup"
                  aria-current={activeTab === "signup" ? "page" : undefined}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] focus-visible:ring-offset-2 ${
                    activeTab === "signup"
                      ? "bg-[#0B63F6] font-semibold text-white shadow-md"
                      : "font-medium text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <UserPlus
                    aria-hidden="true"
                    className="h-4 w-4"
                    strokeWidth={2}
                  />
                  Register
                </Link>
              </nav>

              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: EASE_OUT }}
              >
                {children}
              </motion.div>
            </section>
          </motion.div>
        </main>
      </div>
    </MotionConfig>
  );
}
