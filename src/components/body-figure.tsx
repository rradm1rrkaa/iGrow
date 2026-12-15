/** Условная фигура: рост задаёт высоту, ИМТ плавно меняет ширину. */
export function BodyFigure({ heightCm, bmi, sex }: { heightCm: number; bmi: number; sex: "male" | "female" }) {
  const k = 1.3; // пикселей на см
  const h = heightCm * k, floor = 306, top = floor - h, u = h / 100, cx = 105;
  const b = Math.min(42, Math.max(15, bmi));
  const f = b < 22 ? 0.78 + ((b - 15) / 7) * 0.22 : 1 + ((b - 22) / 20) * 0.75;
  const y = (p: number) => top + u * p;
  const male = sex === "male";
  const sh = (male ? 12.6 : 10.6) * u * (0.6 + 0.4 * f), waist = (male ? 8 : 6.8) * u * f ** 1.25, hip = (male ? 8.6 : 9.6) * u * f, limb = 4.6 * u * (0.45 + 0.55 * f), leg = 7.2 * u * (0.4 + 0.6 * f);
  const torso = `M${cx - sh} ${y(19)} C${cx - sh} ${y(30)} ${cx - waist} ${y(32)} ${cx - waist} ${y(38)} C${cx - waist} ${y(44)} ${cx - hip} ${y(45)} ${cx - hip} ${y(52)} H${cx + hip} C${cx + hip} ${y(45)} ${cx + waist} ${y(44)} ${cx + waist} ${y(38)} C${cx + waist} ${y(32)} ${cx + sh} ${y(30)} ${cx + sh} ${y(19)} Q${cx + sh * 0.8} ${y(16)} ${cx} ${y(15.5)} Q${cx - sh * 0.8} ${y(16)} ${cx - sh} ${y(19)}Z`;
  const legX = Math.max(leg / 2 + 1, hip - leg / 2), hand = Math.max(sh + limb * 0.9, hip + limb * 0.9);
  return (
    <svg viewBox="0 0 250 316" className="h-72 w-full" role="img" aria-label={`Условная фигура ростом ${Math.round(heightCm)} см`}>
      {[100, 120, 140, 160, 180, 200, 220].map((cm) => (
        <g key={cm}><line x1="30" x2="212" y1={floor - cm * k} y2={floor - cm * k} stroke="var(--line)" /><text x="218" y={floor - cm * k + 4} fontSize="12" fill="var(--muted)">{cm}</text></g>
      ))}
      <line x1="20" x2="230" y1={floor} y2={floor} stroke="var(--muted)" strokeWidth="2" />
      <g fill="var(--accent)" stroke="var(--accent)" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx={cx} cy={y(6.6)} rx={4.5 * u * (0.85 + 0.15 * f)} ry={6.2 * u} stroke="none" />
        <line x1={cx} x2={cx} y1={y(11)} y2={y(17)} strokeWidth={4.6 * u * (0.7 + 0.3 * f)} />
        <path d={torso} strokeWidth="1" />
        {[-1, 1].map((s) => (
          <g key={s} fill="none">
            <path d={`M${cx + s * (sh - limb * 0.35)} ${y(20)} Q${cx + s * (hand + 2)} ${y(33)} ${cx + s * hand} ${y(47)}`} strokeWidth={limb} />
            <path d={`M${cx + s * legX} ${y(52)} L${cx + s * Math.max(leg * 0.5, legX * 0.85)} ${y(96)}`} strokeWidth={leg} />
          </g>
        ))}
      </g>
    </svg>
  );
}
