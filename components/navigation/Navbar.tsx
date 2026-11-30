"use client";

import Link from "next/link";
import { useState } from "react";
import { ShieldCheck, Search, Users, GitCompare, Camera, Menu, X } from "lucide-react";

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand identity */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-navy-900 transition hover:opacity-90"
            aria-label="NetaLens Home"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-navy-900 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-navy-900">NetaLens</span>
              <span className="block text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                Source-Backed Civic Intelligence
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop Primary Navigation */}
        <nav className="hidden md:flex md:items-center md:gap-1 text-sm font-medium text-slate-700" aria-label="Main Navigation">
          <Link
            href="/identify"
            className="flex items-center gap-1.5 rounded-md px-3 py-2 transition hover:bg-slate-100 hover:text-navy-900"
          >
            <Camera className="h-4 w-4 text-slate-500" />
            <span>Identify</span>
          </Link>
          <Link
            href="/search"
            className="flex items-center gap-1.5 rounded-md px-3 py-2 transition hover:bg-slate-100 hover:text-navy-900"
          >
            <Search className="h-4 w-4 text-slate-500" />
            <span>Search</span>
          </Link>
          <Link
            href="/compare"
            className="flex items-center gap-1.5 rounded-md px-3 py-2 transition hover:bg-slate-100 hover:text-navy-900"
          >
            <GitCompare className="h-4 w-4 text-slate-500" />
            <span>Compare</span>
          </Link>
          <Link
            href="/politicians"
            className="flex items-center gap-1.5 rounded-md px-3 py-2 transition hover:bg-slate-100 hover:text-navy-900"
          >
            <Users className="h-4 w-4 text-slate-500" />
            <span>Politicians</span>
          </Link>
          <Link
            href="/sources"
            className="flex items-center gap-1.5 rounded-md px-3 py-2 transition hover:bg-slate-100 hover:text-navy-900"
          >
            <ShieldCheck className="h-4 w-4 text-slate-500" />
            <span>Sources</span>
          </Link>
        </nav>

        {/* Mobile menu button */}
        <div className="flex md:hidden">
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-md p-2 text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-navy-800"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation panel */}
      {mobileMenuOpen && (
        <div className="border-b border-slate-200 bg-white px-4 pt-2 pb-4 md:hidden">
          <nav className="flex flex-col space-y-1 text-base font-medium text-slate-700">
            <Link
              href="/identify"
              className="flex items-center gap-2 rounded-md px-3 py-2.5 hover:bg-slate-50 hover:text-navy-900"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Camera className="h-5 w-5 text-slate-500" />
              <span>Identify</span>
            </Link>
            <Link
              href="/search"
              className="flex items-center gap-2 rounded-md px-3 py-2.5 hover:bg-slate-50 hover:text-navy-900"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Search className="h-5 w-5 text-slate-500" />
              <span>Search</span>
            </Link>
            <Link
              href="/compare"
              className="flex items-center gap-2 rounded-md px-3 py-2.5 hover:bg-slate-50 hover:text-navy-900"
              onClick={() => setMobileMenuOpen(false)}
            >
              <GitCompare className="h-5 w-5 text-slate-500" />
              <span>Compare</span>
            </Link>
            <Link
              href="/politicians"
              className="flex items-center gap-2 rounded-md px-3 py-2.5 hover:bg-slate-50 hover:text-navy-900"
              onClick={() => setMobileMenuOpen(false)}
            >
              <Users className="h-5 w-5 text-slate-500" />
              <span>Politicians</span>
            </Link>
            <Link
              href="/sources"
              className="flex items-center gap-2 rounded-md px-3 py-2.5 hover:bg-slate-50 hover:text-navy-900"
              onClick={() => setMobileMenuOpen(false)}
            >
              <ShieldCheck className="h-5 w-5 text-slate-500" />
              <span>Sources</span>
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
