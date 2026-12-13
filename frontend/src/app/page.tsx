"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  Shield,
  Lock,
  MessageSquare,
  Users,
  Smile,
  Reply,
  Clock,
  CheckCheck,
  ArrowRight,
  Sparkles,
  Globe,
  Terminal,
  Zap,
} from "lucide-react";

export default function SignalLandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-white text-[#1b1b1b] font-sans selection:bg-[#2c6bed] selection:text-white">
      {/* ========================================================= */}
      {/* STICKY NAVBAR (Authentic Signal.org Top Bar)              */}
      {/* ========================================================= */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-200/80">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-[#2c6bed] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <MessageSquare className="w-5 h-5 text-white fill-white" />
            </div>
            <span className="text-2xl font-extrabold tracking-tight text-[#1b1b1b]">
              Signal
            </span>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-[15px] font-medium text-gray-700">
            <a href="#features" className="hover:text-[#2c6bed] transition-colors">
              Features
            </a>
            <a href="#security" className="hover:text-[#2c6bed] transition-colors">
              Security
            </a>
            <a href="#demo-credentials" className="hover:text-[#2c6bed] transition-colors">
              Evaluator Demo
            </a>
            <a
              href="https://github.com/KavishSingla/signal-clone"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#2c6bed] transition-colors flex items-center gap-1.5"
            >
              <Globe className="w-4 h-4" />
              GitHub
            </a>
          </nav>

          {/* CTA Action Buttons */}
          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/chat"
                className="px-5 py-2.5 rounded-full bg-[#2c6bed] hover:bg-[#1e54c7] text-white font-semibold text-sm shadow-sm flex items-center gap-2 transition-all"
              >
                Open Web Messenger
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-5 py-2.5 rounded-full text-[#2c6bed] hover:bg-blue-50 font-semibold text-sm transition-colors"
                >
                  Log In
                </Link>
                <Link
                  href="/register"
                  className="px-5 py-2.5 rounded-full bg-[#2c6bed] hover:bg-[#1e54c7] text-white font-semibold text-sm shadow-sm flex items-center gap-1.5 transition-all"
                >
                  Get Signal
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ========================================================= */}
      {/* HERO SECTION (Signal's Iconic #9dbbf8 Sky-Blue Canvas)    */}
      {/* ========================================================= */}
      <section className="relative bg-[#9dbbf8] overflow-hidden pt-16 pb-24 lg:py-28 border-b border-blue-300/50">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Headline & CTAs */}
          <div className="lg:col-span-6 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 backdrop-blur-sm text-[#1e54c7] text-xs font-bold uppercase tracking-wider shadow-sm">
              <Sparkles className="w-3.5 h-3.5" />
              Full-Stack Real-Time WebSockets Clone
            </div>

            <h1 className="text-5xl sm:text-6xl lg:text-[64px] font-extrabold tracking-tight text-[#1b1b1b] leading-[1.08]">
              Speak Freely
            </h1>

            <p className="text-lg sm:text-xl text-[#1b1b1b]/85 leading-relaxed max-w-xl font-normal">
              Say &ldquo;hello&rdquo; to a different messaging experience. An unexpected
              focus on privacy and real-time speed, combined with all of the
              features you expect—quoted replies, emoji reactions, group admin
              controls, and live read receipts.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              {user ? (
                <Link
                  href="/chat"
                  className="px-7 py-4 rounded-xl bg-white text-[#2c6bed] hover:bg-gray-50 font-bold text-base shadow-lg hover:shadow-xl transition-all flex items-center gap-2.5"
                >
                  Continue as {user.display_name}
                  <ArrowRight className="w-5 h-5" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="px-7 py-4 rounded-xl bg-white text-[#2c6bed] hover:bg-gray-50 font-bold text-base shadow-lg hover:shadow-xl transition-all flex items-center gap-2"
                  >
                    Launch Signal Web
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                  <Link
                    href="/register"
                    className="px-7 py-4 rounded-xl bg-[#2c6bed] text-white hover:bg-[#1e54c7] font-bold text-base shadow-md transition-all"
                  >
                    Create New Account
                  </Link>
                </>
              )}
            </div>

            {/* Quick Evaluator Hint Pill */}
            <div className="pt-2">
              <a
                href="#demo-credentials"
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#1b1b1b]/80 hover:text-[#1b1b1b] underline underline-offset-4"
              >
                Evaluating this project? View instant demo login credentials ↓
              </a>
            </div>
          </div>

          {/* Right Column: Tilted Interactive Signal Chat Mockup */}
          <div className="lg:col-span-6 relative flex justify-center">
            {/* Floating Phone Mockup */}
            <div className="w-full max-w-md bg-[#121212] text-white rounded-3xl shadow-2xl border-[6px] border-[#262626] overflow-hidden transform lg:rotate-2 hover:rotate-0 transition-transform duration-500">
              {/* Mockup Header */}
              <div className="bg-[#1b1b1b] px-5 py-4 flex items-center justify-between border-b border-zinc-800">
                <div className="flex items-center gap-3">
                  <img
                    src="https://api.dicebear.com/9.x/avataaars/svg?seed=alice"
                    alt="Alice"
                    className="w-10 h-10 rounded-full bg-zinc-800"
                  />
                  <div>
                    <div className="font-bold text-sm flex items-center gap-1.5">
                      Alice Smith
                      <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      Signal Clone Core Devs • Online
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-zinc-400">
                  <Lock className="w-4 h-4 text-[#2c6bed]" />
                </div>
              </div>

              {/* Mockup Chat Stream */}
              <div className="p-5 space-y-4 bg-[#121212] text-sm">
                {/* Incoming Bubble */}
                <div className="flex flex-col items-start max-w-[82%]">
                  <div className="bg-[#262626] text-zinc-100 px-4 py-2.5 rounded-2xl rounded-tl-sm shadow">
                    Hey Kavish! I just pushed the final Tailwind dark-mode polish
                    for the sidebar. 🚀
                  </div>
                  <span className="text-[10px] text-zinc-500 mt-1 ml-1">
                    10:41 AM
                  </span>
                </div>

                {/* Outgoing Bubble with Quoted Reply & Reaction */}
                <div className="flex flex-col items-end">
                  <div className="max-w-[85%] bg-[#2c6bed] text-white px-4 py-2.5 rounded-2xl rounded-tr-sm shadow-md">
                    {/* Quoted Message Inside Bubble */}
                    <div className="mb-2 pl-2.5 py-1 border-l-2 border-white/80 bg-black/20 rounded text-xs text-blue-100">
                      <div className="font-bold text-white text-[11px]">
                        Alice Smith
                      </div>
                      <div className="truncate">
                        Hey Kavish! I just pushed the final Tailwind...
                      </div>
                    </div>
                    Awesome work Alice! WebSockets, quoted replies, and reactions
                    are syncing in real time.
                  </div>
                  {/* Reaction Pill + Read Receipt */}
                  <div className="flex items-center gap-2 mt-1 mr-1">
                    <span className="bg-[#262626] border border-zinc-700 text-xs px-2 py-0.5 rounded-full">
                      🔥 2
                    </span>
                    <span className="bg-[#262626] border border-zinc-700 text-xs px-2 py-0.5 rounded-full">
                      ❤️ 1
                    </span>
                    <span className="text-[10px] text-zinc-400 flex items-center gap-0.5">
                      10:42 AM <CheckCheck className="w-3.5 h-3.5 text-[#2c6bed]" />
                    </span>
                  </div>
                </div>

                {/* Incoming Typing Indicator */}
                <div className="flex items-center gap-2 text-xs text-zinc-400 pt-1">
                  <div className="bg-[#262626] px-3.5 py-2 rounded-full flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:300ms]" />
                  </div>
                  <span>Alice is typing...</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* WHY SIGNAL SECTION (Value Proposition)                    */}
      {/* ========================================================= */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-4">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1b1b1b]">
            Why use Signal?
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Explore below to see why Signal is a simple, powerful, and secure
            real-time messenger built with modern web technologies.
          </p>
        </div>
      </section>

      {/* ========================================================= */}
      {/* FEATURE GRID (4 Signal.org Pastel Feature Cards)          */}
      {/* ========================================================= */}
      <section id="features" className="pb-24 bg-[#f6f6f6] pt-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Card 1 */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-sm border border-gray-100 flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 text-[#2c6bed] flex items-center justify-center mb-6">
                <Zap className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-[#1b1b1b] mb-3">
                  Say Anything in Real Time
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  Powered by persistent bi-directional FastAPI WebSockets. Share
                  text, high-resolution image attachments, documents, and live
                  typing indicators with sub-10ms local latency and automatic
                  delivery/read checkmarks (<code className="text-[#2c6bed] font-bold">✓✓</code>).
                </p>
              </div>
            </div>

            {/* Card 2 */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-sm border border-gray-100 flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-6">
                <Reply className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-[#1b1b1b] mb-3">
                  Quoted Replies & Emoji Reactions
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  Hover over any message bubble to quote-reply directly to a
                  specific thought or react with instant emoji pills (❤️, 👍, 😂,
                  🔥, 🎉) that synchronize live across every connected browser
                  window.
                </p>
              </div>
            </div>

            {/* Card 3 */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-sm border border-gray-100 flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-6">
                <Users className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-[#1b1b1b] mb-3">
                  Gather the Group
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  Group chats make it effortless to stay connected to your lab,
                  study squad, or core dev team. Creators get full Admin
                  privileges to add or remove members via the slide-out Group
                  Info drawer.
                </p>
              </div>
            </div>

            {/* Card 4 */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-sm border border-gray-100 flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-6">
                <Clock className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-[#1b1b1b] mb-3">
                  Disappearing Messages & Privacy Controls
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  Take control of your conversation footprint. Configure
                  per-conversation disappearing timers (5m, 1h, 1d), clear chat
                  histories, or delete entire threads with cascading SQLite
                  cleanup.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* SECURITY & ARCHITECTURE BANNER                            */}
      {/* ========================================================= */}
      <section id="security" className="py-20 bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-[#2c6bed] text-xs font-bold uppercase tracking-wide">
              <Shield className="w-4 h-4" />
              No Ads. No Trackers. No Kidding.
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#1b1b1b] tracking-tight">
              Engineered with FastAPI, Next.js & Normalized SQLite
            </h2>
            <p className="text-gray-600 text-lg leading-relaxed">
              There are no creepy ads, no affiliate marketers, and no bloat. Just
              clean REST endpoints, Bcrypt password hashing, JWT authentication,
              and a multi-session WebSocket manager built for speed and
              reliability.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-[#f6f6f6]">
                <div className="text-2xl font-extrabold text-[#2c6bed]">22</div>
                <div className="text-xs font-medium text-gray-600 mt-0.5">
                  Pre-Seeded Users
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#f6f6f6]">
                <div className="text-2xl font-extrabold text-[#2c6bed]">18</div>
                <div className="text-xs font-medium text-gray-600 mt-0.5">
                  Active Chats & Groups
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-[#f6f6f6]">
                <div className="text-2xl font-extrabold text-[#2c6bed]">120+</div>
                <div className="text-xs font-medium text-gray-600 mt-0.5">
                  Seeded Messages & Replies
                </div>
              </div>
            </div>
          </div>

          {/* Evaluator Quick-Login Card */}
          <div
            id="demo-credentials"
            className="lg:col-span-5 bg-[#1b1b1b] text-white rounded-3xl p-8 shadow-xl border border-zinc-800 space-y-5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Terminal className="w-5 h-5 text-[#9dbbf8]" />
                <span className="font-bold text-base">
                  Instant Evaluator Login
                </span>
              </div>
              <span className="text-[11px] bg-[#2c6bed] text-white px-2.5 py-0.5 rounded-full font-semibold">
                Pre-Seeded DB
              </span>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              Use any of these pre-seeded accounts to test 1-on-1 chats, 5
              multi-member groups, unread badges, and real-time WebSockets in two
              browser windows:
            </p>

            <div className="space-y-2.5 text-xs font-mono bg-[#121212] p-4 rounded-2xl border border-zinc-800">
              <div className="flex justify-between py-1 border-b border-zinc-800">
                <span className="text-zinc-400">Primary (Group Admin):</span>
                <span className="text-[#9dbbf8] font-bold">
                  kavish / password123
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-800">
                <span className="text-zinc-400">Second User (Window 2):</span>
                <span className="text-emerald-400 font-bold">
                  alice / password123
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-800">
                <span className="text-zinc-400">Third User:</span>
                <span className="text-amber-400 font-bold">
                  bob / password123
                </span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-zinc-400">Mock OTP (for Register):</span>
                <span className="text-white font-bold">123456</span>
              </div>
            </div>

            <Link
              href={user ? "/chat" : "/login"}
              className="w-full py-3.5 rounded-xl bg-[#2c6bed] hover:bg-[#1e54c7] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-md"
            >
              {user ? "Go Straight to Your Chats" : "Go to Login Screen"}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* AUTHENTIC SIGNAL DARK FOOTER                              */}
      {/* ========================================================= */}
      <footer className="bg-[#3c3744] text-white py-14">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#2c6bed] flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-white fill-white" />
            </div>
            <span className="font-bold text-lg">Signal Messenger Clone</span>
          </div>

          <p className="text-xs text-gray-300 text-center sm:text-right">
            Built by <strong>Kavish Singla</strong> • FastAPI + Next.js +
            WebSockets + SQLite
          </p>
        </div>
      </footer>
    </div>
  );
}
