import { Link } from 'react-router-dom';
import { Reveal } from '../components/Reveal';
import { ThreeNodeMotif } from '../components/ThreeNodeMotif';

export function NewsPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
      {/* Same editorial masthead as the Programs page: heading over a hairline,
          so the two content pages open the same way without a shared component. */}
      <header className="border-b border-ink/15 pb-6">
        <h1 className="text-title text-burgundy-deep">Community news</h1>
        <p className="measure mt-3 text-lg leading-8 text-ink-soft">Updates and announcements from AmalLink community initiatives.</p>
      </header>
      <Reveal as="section" aria-label="News updates" className="mt-8 rounded-frame border border-paper-edge bg-paper-deep px-6 py-14 text-center sm:px-10">
        <ThreeNodeMotif variant="mark" size={48} className="mx-auto text-burgundy" />
        <h2 className="mt-5 text-xl text-ink">No news updates are currently published</h2>
        <p className="mx-auto mt-3 max-w-lg leading-7 text-ink-soft">Announcements will appear here when AmalLink publishes them. In the meantime, you can browse programs that are open for registration.</p>
        <Link to="/programs" className="btn-primary mt-6">Browse open programs</Link>
      </Reveal>
    </div>
  );
}
