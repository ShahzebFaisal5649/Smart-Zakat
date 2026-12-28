import { lazy, Suspense } from 'react';

const wrap = (load, height) => {
  const View = lazy(load);
  return (props) => (
    <Suspense fallback={<div className="three-wait" style={{ minHeight: height }}><p className="fallback">Loading the 3D view...</p></div>}>
      <View {...props} />
    </Suspense>
  );
};

export const Stacks = wrap(() => import('./ZakatStacks'), 320);
export const Country = wrap(() => import('./CountryView'), 420);
export const Path = wrap(() => import('./PledgePath'), 600);
