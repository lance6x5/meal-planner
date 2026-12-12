import FeedbackMenu from './FeedbackMenu.jsx';
import VisitCounter from './VisitCounter.jsx';
import StudioCredit from './StudioCredit.jsx';
import { APP_VERSION } from '../lib/feedback.js';

export default function Footer() {
  return (
    <footer className="app-footer">
      <div className="gingham-band" aria-hidden="true" />
      <div className="footer-inner">
        <FeedbackMenu version={APP_VERSION} />
        <p className="small">
          Your recipes, meal plans and grocery lists stay in this browser. No account, no uploads; the only outside
          request is one anonymous visit count.
        </p>
        <p className="app-version small">Simmer v{APP_VERSION}</p>
        <VisitCounter />
        <StudioCredit />
      </div>
    </footer>
  );
}
