import { lazy, Suspense } from 'react';

const ZakatStacks = lazy(() => import('./ZakatStacks'));

const LazyStacks = (props) => (
  <Suspense fallback={<div className="stacks"><p className="stacks-fallback">Loading the 3D view...</p></div>}>
    <ZakatStacks {...props} />
  </Suspense>
);

export default LazyStacks;
