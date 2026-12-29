import { useEffect, useRef, useState } from 'react';
import { createStage } from './stage';
import { GOLD, SILVER, ingot, shadowFloor, stone, slab } from './props';
import { pkr } from '../lib/format';
import { GOLD_NISAB_GRAMS, SILVER_NISAB_GRAMS } from '../../../shared/zakat';

// Volume = weight / density, so the two bars are the sizes the two nisab weights really are.
const side = (grams, density) => Math.cbrt(grams / density);
const GOLD_SIDE = side(GOLD_NISAB_GRAMS, 19.32) * 0.55;
const SILVER_SIDE = side(SILVER_NISAB_GRAMS, 10.49) * 0.55;

/** The gold and silver nisab as bars in true proportion to each other. */
export default function Ingots({ prices }) {
  const holder = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let built = null;
    const stage = createStage(holder.current, {
      fov: 28, shadows: true, studio: true,
      onResize: (camera) => {
        const d = Math.max(7.6, 13 / camera.aspect);
        camera.position.set(0, d * 0.46, d * 0.89);
        camera.lookAt(0, 0.45, 0);
      },
      onFrame: ({ state, time, reduced }) => {
        if (!built) return false;
        built.bars.forEach((bar, i) => { bar.rotation.y = 0.35 - i * 0.7 + state.drag + (reduced ? 0 : Math.sin(time * 0.5 + i) * 0.14 + state.pointer.x * 0.5); });
        return true;
      },
    });
    if (!stage) { queueMicrotask(() => setFailed(true)); return undefined; }
    const { scene } = stage;
    stage.daylight(6);
    scene.add(shadowFloor(30, 0.3));
    const tray = slab(6.4, 0.24, 3, stone('#12295c', '#7288c2'), 0.1);
    tray.position.y = 0.12;
    const bars = [
      ingot(GOLD_SIDE * 1.9, GOLD_SIDE * 0.62, GOLD_SIDE * 0.95, GOLD, '87.48 g'),
      ingot(SILVER_SIDE * 1.9, SILVER_SIDE * 0.62, SILVER_SIDE * 0.95, SILVER, '612.36 g'),
    ];
    bars[0].position.set(-1.6, 0.24, 0.2);
    bars[1].position.set(1.35, 0.24, -0.1);
    scene.add(tray, ...bars);
    built = { bars };
    stage.resize();
    return () => stage.dispose();
  }, []);

  return (
    <figure className="ingots">
      {failed ? null : <div ref={holder} className="ingots-canvas" role="img" aria-label="The gold nisab and the silver nisab as bars, drawn to scale" />}
      <figcaption>
        <span><strong>Gold nisab</strong>87.48 g (7.5 tola){prices ? `, ${pkr(prices.goldNisabThreshold)}` : ''}</span>
        <span><strong>Silver nisab</strong>612.36 g (52.5 tola){prices ? `, ${pkr(prices.silverNisabThreshold)}` : ''}</span>
        <small>Both bars are drawn to scale with each other. Drag to turn them.</small>
      </figcaption>
    </figure>
  );
}
