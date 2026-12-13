import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AmalChat } from './AmalChat';
import { AppStatus } from './AppStatus';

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
      <a href="#main-content" className="fixed left-4 top-3 z-[60] -translate-y-24 rounded-control bg-burgundy px-4 py-3 font-semibold text-white transition-transform focus:translate-y-0">Skip to main content</a>
      <header className="sticky top-0 z-30 border-b border-paper-edge bg-paper">
        <div className="mx-auto flex min-h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-8 lg:min-h-20">
          <Link to="/" className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-control" aria-label="AmalLink home">
            <img src="/icons/amallink-logo.svg" alt="" width="40" height="40" className="h-10 w-10" />
            <span className="font-sans text-lg font-bold tracking-tight text-burgundy sm:text-xl">AmalLink</span>
          </Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {navigation.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => `flex min-h-11 items-center rounded-control px-4 py-2 text-sm font-semibold transition-colors hover:bg-paper-deep active:bg-paper-edge ${isActive ? 'text-burgundy-deep' : 'text-ink-soft hover:text-burgundy-deep'}`}>{item.label}</NavLink>
            ))}
          </nav>
        </div>
        <AppStatus />
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-0">{children}</main>

      <footer className="border-t border-paper-edge bg-paper-deep">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-3"><img src="/icons/amallink-logo.svg" alt="" width="36" height="36" className="h-9 w-9" /><div><p className="font-sans font-bold text-burgundy">AmalLink</p><p className="mt-1 text-sm text-ink-soft">Community programs and participation.</p></div></div>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-4">{navigation.map((item) => <Link key={item.to} to={item.to} className="inline-flex min-h-11 items-center rounded-control text-sm font-semibold text-burgundy hover:underline active:bg-paper-edge">{item.label}</Link>)}</nav>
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
