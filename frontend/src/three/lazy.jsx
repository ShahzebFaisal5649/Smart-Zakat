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
export const Scale = wrap(() => import('./BalanceScale'), 340);
export const Jar = wrap(() => import('./CoinJar'), 320);
export const NisabBars = wrap(() => import('./Ingots'), 260);
export const Table = wrap(() => import('./StillLife'), 300);
export const Columns = wrap(() => import('./CoinColumns'), 300);
export const Trays = wrap(() => import('./DeskTrays'), 320);
export const Track = wrap(() => import('./PledgeTrack'), 240);
