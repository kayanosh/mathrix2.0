/** How much of a topic a student has got right, as a small ring: green when all of it. */
export default function ProgressRing({ value, size = 22 }: { value: number; size?: number }) {
  const r = 9;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden className="shrink-0">
      <circle cx={11} cy={11} r={r} fill="none" stroke="#e5e7eb" strokeWidth={2.5} />
      <circle
        cx={11}
        cy={11}
        r={r}
        fill="none"
        stroke={value >= 0.999 ? "#16a34a" : "#4f46e5"}
        strokeWidth={2.5}
        strokeDasharray={`${c * value} ${c}`}
        transform="rotate(-90 11 11)"
      />
    </svg>
  );
}
