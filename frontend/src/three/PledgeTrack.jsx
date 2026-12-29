import { useEffect, useRef, useState } from 'react';
import { createStage } from './stage';
import { buildJourney } from './journey';
import { PLEDGE_LABEL, PLEDGE_STAGES } from '../../../shared/rules';

/** Where one pledge has got to: the purse stands at its latest confirmed station. */
export default function PledgeTrack({ status }) {
  const holder = useRef(null);
  const update = useRef(null);
  const [failed, setFailed] = useState(false);
  const at = Math.max(0, PLEDGE_STAGES.findIndex((s) => s.key === status));

  useEffect(() => {
    let goal = 0, shown = 0, built = null;
    const stage = createStage(holder.current, {
      fov: 28, shadows: true, studio: true,
      onResize: (camera) => {
        const d = Math.max(13, 31 / camera.aspect);
        camera.position.set(0, 0.6 + d * 0.45, d * 0.89);
        camera.lookAt(0, 0.6, 0);
      },
      onFrame: ({ dt, time, reduced, state }) => {
        if (!built) return false;
        shown = reduced ? goal : shown + Math.sign(goal - shown) * Math.min(Math.abs(goal - shown), dt * 0.7);
        const moving = Math.abs(goal - shown) > 0.001;
        built.move(shown, moving);
        if (!moving && !reduced) built.purse.position.y += Math.abs(Math.sin(time * 2.2)) * 0.16;
        built.root.rotation.y = state.drag * 0.2 + state.pointer.x * 0.05;
        return true;
      },
    });
    if (!stage) { queueMicrotask(() => setFailed(true)); return undefined; }
    const { THREE, scene } = stage;
    stage.daylight(10);
    const root = new THREE.Group();
    scene.add(root);
    built = { ...buildJourney(THREE, root), root };
    update.current = (p) => { goal = p; stage.request(); };
    stage.resize();
    return () => { update.current = null; stage.dispose(); };
  }, []);

  useEffect(() => update.current?.(at / 3), [at]);

  return (
    <figure className="track">
      {failed ? null : <div ref={holder} className="track-canvas" role="img" aria-label={`This pledge is at the stage: ${PLEDGE_LABEL[status]}`} />}
      <ol>
        {PLEDGE_STAGES.map((s, i) => <li key={s.key} className={status !== 'cancelled' && i <= at ? 'on' : ''}>{s.label}</li>)}
      </ol>
    </figure>
  );
}
