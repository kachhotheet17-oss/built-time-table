import { useState } from 'react';

export default function FlipCard3D({ front, back, label }) {
  const [flipped, setFlipped] = useState(false);

  const toggle = () => setFlipped((prev) => !prev);

  return (
    <div
      className={`flip-3d-container ${flipped ? 'is-flipped' : ''}`}
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      aria-label={label}
      onClick={toggle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle();
        }
      }}
      style={{ cursor: 'pointer' }}
    >
      <div className="flip-3d-inner">
        <div className="flip-3d-face">{front}</div>
        <div className="flip-3d-face flip-3d-back">{back}</div>
      </div>
    </div>
  );
}
