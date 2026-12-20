import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AmalChat } from './AmalChat';
import { AppStatus } from './AppStatus';
import { ThreeNodeMotif } from './ThreeNodeMotif';

// Hand-drawn 24 viewBox marks: a house for Home, the logo's three connected
// people for Programs, and a folded sheet for News.
const navigation = [
  {
    label: 'Home',
    to: '/',
    icon: <><path d="M4 10.5 12 4l8 6.5" /><path d="M6 9.5V19a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V9.5" /><path d="M10 20v-5h4v5" /></>,
  },
  {
    label: 'Programs',
    to: '/programs',
    icon: <><circle cx="12" cy="8" r="2.4" /><circle cx="6" cy="17" r="2.4" /><circle cx="18" cy="17" r="2.4" /><path d="M11 10.2 7 14.8" /><path d="m13 10.2 4 4.6" /><path d="M8.4 17h7.2" /></>,
  },
  {
    label: 'News',
    to: '/news',
    icon: <><path d="M6 4h12v16H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" /><path d="M9 8h6" /><path d="M9 12h6" /><path d="M9 16h4" /></>,
  },
];

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <a href="#main-content" className="fixed left-4 top-3 z-[60] -translate-y-24 rounded-control bg-paper px-4 py-3 font-semibold text-burgundy-deep transition-transform focus:translate-y-0">Skip to main content</a>
      <header className="surface-dark sticky top-0 z-30 shadow-elevated">
        <div className="mx-auto flex min-h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-8 lg:min-h-20">
          <Link to="/" className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-control" aria-label="AmalLink home">
            <img src="/icons/amallink-logo.svg" alt="" width="40" height="40" className="h-10 w-10 rounded-full bg-paper p-1" />
            <span className="font-display text-xl font-semibold tracking-tight text-on-dark sm:text-2xl">AmalLink</span>
          </Link>
          {/* Active state is a filled burgundy chip, not the underline the bottom
              bar uses, so the top nav and the mobile tabs each keep their own
              language instead of looking like the same pattern twice. The chip
              is driven by aria-current, which NavLink sets for the active route. */}
          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {navigation.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className="nav-chip">{item.label}</NavLink>
            ))}
          </nav>
        </div>
        <AppStatus />
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1">{children}</main>

      {/* The bottom-nav clearance belongs on the footer, not main: main's padding ended before the footer, so the fixed bar covered the footer's last links. */}
      <footer className="surface-dark relative overflow-hidden border-t border-on-dark/15 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 hidden text-on-dark/10 md:block">
          <ThreeNodeMotif variant="backdrop" size={280} />
        </div>
        <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-3">
            <img src="/icons/amallink-logo.svg" alt="" width="40" height="40" className="h-10 w-10 rounded-full bg-paper p-1" />
            <div>
              <p className="font-display text-xl font-semibold tracking-tight text-on-dark sm:text-2xl">AmalLink</p>
              <p className="mt-1 text-sm text-on-dark-soft">Community programs and participation.</p>
            </div>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5">
            {navigation.map((item) => <Link key={item.to} to={item.to} className="inline-flex min-h-11 items-center rounded-control text-sm font-semibold text-on-dark underline decoration-on-dark/30 decoration-2 underline-offset-4 hover:decoration-on-dark active:bg-burgundy">{item.label}</Link>)}
          </nav>
        </div>
      </footer>

      <AmalChat />

      <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-paper-edge bg-paper pb-[env(safe-area-inset-bottom)] md:hidden">
        {navigation.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => `relative flex min-h-[4.5rem] flex-col items-center justify-center gap-1 px-1 py-2 text-xs font-semibold transition-colors hover:bg-paper-deep active:bg-paper-edge ${isActive ? 'text-burgundy' : 'text-ink-soft'}`}>
            {({ isActive }) => (
              <>
                <span aria-hidden="true" className={`absolute inset-x-6 top-0 h-[3px] origin-center rounded-b-full bg-burgundy transition-transform duration-200 motion-reduce:transition-none ${isActive ? 'scale-x-100' : 'scale-x-0'}`} />
                <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{item.icon}</svg>{item.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
