// Положение снежинок посчитано заранее: одинаковая разметка на сервере и в браузере
const FLAKES = Array.from({ length: 26 }, (_, i) => ({ left: (i * 37 + 5) % 100, size: 3 + (i * 7) % 5, time: 9 + (i * 5) % 11, delay: -((i * 13) % 20), o: 0.35 + ((i * 3) % 5) / 10 }));

export function Festive() {
  return (
    <>
      <div className="snow" aria-hidden>
        {FLAKES.map((f, i) => <i key={i} style={{ left: `${f.left}%`, width: f.size, height: f.size, opacity: f.o, animationDuration: `${f.time}s`, animationDelay: `${f.delay}s` }} />)}
      </div>
      <svg className="garland" aria-hidden>
        <defs>
          <pattern id="lights" width="180" height="30" patternUnits="userSpaceOnUse">
            <path d="M0 3Q45 22 90 3" fill="none" stroke="var(--muted)" strokeWidth="1.5" />
            <path d="M90 3Q135 22 180 3" fill="none" stroke="var(--muted)" strokeWidth="1.5" />
            {[8, 38, 68, 98, 128, 158].map((x, i) => <circle key={x} cx={x + 7} cy={[11, 17, 13, 11, 17, 13][i]} r="4.5" />)}
          </pattern>
        </defs>
        <rect width="100%" height="30" fill="url(#lights)" />
      </svg>
    </>
  );
}
