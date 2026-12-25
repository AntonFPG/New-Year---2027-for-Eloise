import React from 'react';

export interface HeartParticle {
  id: number;
  x: number;
  y: number;
  driftX: number;
  size: number;
  color: string;
}

interface HeartBurstProps {
  particles: HeartParticle[];
}

export const HeartBurst: React.FC<HeartBurstProps> = ({ particles }) => {
  if (particles.length === 0) return null;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-[200] overflow-hidden"
      aria-hidden="true"
    >
      {particles.map((p) => (
        <svg
          key={p.id}
          viewBox="0 0 24 24"
          className="fixed animate-float-heart"
          style={
            {
              left: `${p.x}px`,
              top: `${p.y}px`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              '--drift-x': `${p.driftX}px`,
            } as React.CSSProperties
          }
        >
          <path
            d="M12 21C12 21 3 15.2 3 8.8C3 5.6 5.4 3.5 8.2 3.5C10 3.5 11.4 4.4 12 5.8C12.6 4.4 14 3.5 15.8 3.5C18.6 3.5 21 5.6 21 8.8C21 15.2 12 21 12 21Z"
            fill={p.color}
            stroke="#4a3746"
            strokeWidth="1.4"
          />
        </svg>
      ))}
    </div>
  );
};
