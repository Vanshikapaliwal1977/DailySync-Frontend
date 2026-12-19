import { Card } from './ui';

export function SkeletonRows({ count = 3, lead = false }) {
  return (
    <Card aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`ur ${i < count - 1 ? 'row-divider' : ''}`}
          style={{ animationDelay: `${i * 80}ms` }}
        >
          {lead && <span className="skel" style={{ width: 36, height: 36, borderRadius: '50%' }} />}
          <div className="ur-tx" style={{ gap: 8 }}>
            <span className="skel" style={{ height: 14, width: `${70 - i * 12}%` }} />
            <span className="skel" style={{ height: 10, width: '42%' }} />
          </div>
          <span className="skel" style={{ width: 86, height: 24, borderRadius: 999 }} />
        </div>
      ))}
    </Card>
  );
}

export function SkeletonTiles({ count = 4 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="tile" style={{ height: 88 }}>
          <div className="tile-top">
            <span className="skel" style={{ width: 36, height: 36, borderRadius: '50%' }} />
            <span className="skel" style={{ width: 14, height: 20 }} />
          </div>
          <span className="skel" style={{ width: '70%', height: 12 }} />
        </div>
      ))}
    </>
  );
}

export function SkeletonLine({ width = '60%', height = 14, style }) {
  return <span className="skel" style={{ display: 'block', width, height, ...style }} />;
}
