import { Link } from 'react-router-dom';
import './TasbihCounter.css';

export default function TasbihCounter() {
  return (
    <>
      <h2>Daily <span className="text-gold">Tasbih</span> Counter</h2>
      <p className="features-subheading">
        Click to count your dhikr: SubhanAllah, Alhamdulillah, Allahu Akbar.
      </p>

      <div className="star-card home-card star-cta">
        <div className="star-row star-cta__main">
          <span className="star star--icon" aria-hidden="true">
            {/* A string of beads */}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round">
              <circle cx="12" cy="9" r="6.5" strokeWidth="2.4" strokeDasharray="0 3.403" />
              <path d="M12 16.5v5M10.3 21.5h3.4" strokeWidth="1.6" />
            </svg>
          </span>
          <span className="star-card__title">Start your daily dhikr</span>
        </div>
        <Link to="/tasbih" className="btn btn-primary tasbih-open-btn">
          Open Tasbih →
        </Link>
      </div>
    </>
  );
}
