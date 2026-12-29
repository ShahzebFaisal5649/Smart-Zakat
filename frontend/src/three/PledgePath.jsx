import { useEffect, useRef, useState } from 'react';
import { createStage } from './stage';
import { buildJourney } from './journey';
import { PLEDGE_STAGES } from '../../../shared/rules';
import { reducedMotion } from '../lib/hooks';

/** Scrolling moves a purse of coins, and the camera, along the four stations. */
export default function PledgePath() {
  const section = useRef(null);
  const holder = useRef(null);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let progress = reducedMotion() ? 1 : 0, shown = 0, built = null, narrow = false;
    const stage = createStage(holder.current, {
      fov: 30, shadows: true, studio: true,
      onResize: (camera) => { narrow = camera.aspect < 1.2; },
      onFrame: ({ ease, reduced, state }) => {
        if (!built) return false;
        shown += (progress - shown) * ease;
        const x = built.journey.move(shown, !reduced);
        const { camera, sun } = built;
        camera.position.set(x * 0.88 + state.pointer.x, narrow ? 7 : 4.9, narrow ? 14.5 : 10.8);
        camera.lookAt(x * 0.92, 0.75, 0);
        sun.position.set(x - 5, 9, 5);
        sun.target.position.set(x, 0, 0);
        sun.target.updateMatrixWorld();
        return true;
      },
    });
    const area = section.current;
    const onScroll = () => {
      const box = area.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight)));
      if (!reducedMotion()) progress = p;
      setStep(Math.round((reducedMotion() ? 1 : p) * 3));
      stage?.request();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    if (!stage) { queueMicrotask(() => setFailed(true)); return () => window.removeEventListener('scroll', onScroll); }
    const { THREE, scene, camera } = stage;
    const sun = stage.daylight(9);
    built = { camera, sun, journey: buildJourney(THREE, scene) };
    stage.resize();
    onScroll();
    return () => { window.removeEventListener('scroll', onScroll); stage.dispose(); };
  }, []);

  return (
    <section className="path" ref={section} aria-label="How a pledge moves">
      <div className="path-sticky">
        <div className="container path-head">
          <h2>Follow a pledge all the way</h2>
          <p>Nothing is marked as received until an administrator has confirmed it.</p>
        </div>
        {failed ? null : <div ref={holder} className="path-canvas" />}
        <ol className="container path-steps">
          {PLEDGE_STAGES.map((s, i) => (
            <li key={s.key} className={i === step ? 'on' : i < step ? 'past' : ''}>
              <strong>{s.label}</strong><span>{s.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
