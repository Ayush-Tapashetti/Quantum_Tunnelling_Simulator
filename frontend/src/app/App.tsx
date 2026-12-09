import { lazy, Suspense } from 'react';
import { ErrorBoundary } from '../components/ui/primitives';
import { Shell } from '../layouts/Shell';
import { NotFound } from './NotFound';
import { usePath } from './router';

const LearnPage = lazy(() => import('../features/learn/LearnPage'));

/**
 * History routing (no hash URLs), one route per experience.json entry: "/" is the lab,
 * "/learn" is the concept guide, everything else is the not-found view (nginx answers it with a real 404).
 */
export function App() {
  const path = usePath();
  return (
    <ErrorBoundary>
      {path === '/' || path === '/index.html' ? (
        <Shell />
      ) : path === '/learn' ? (
        <Suspense fallback={<div className="p-4 text-muted">loading guide…</div>}>
          <LearnPage />
        </Suspense>
      ) : (
        <NotFound path={path} />
      )}
    </ErrorBoundary>
  );
}
