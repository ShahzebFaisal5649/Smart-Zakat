import { isDemo, resetDemo } from '../lib/demo';

const DemoBanner = () => isDemo && (
  <div className="demo-banner" role="note">
    <span>Demo: invented sample data kept in this browser. No money moves, no email is sent and no files are uploaded.</span>
    <button type="button" onClick={() => { resetDemo(); window.location.assign('/'); }}>Reset demo</button>
  </div>
);

export default DemoBanner;
