/* A step's number (01, 02 …) written in the brown middle of a sunflower, the intro's flower. */
export function StepNum({ n, className = "" }: { n: number; className?: string }) {
  const label = String(n).padStart(2, "0");
  return (
    <span className={`step-sun ${className}`} aria-label={`Step ${n}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/home/sunflowers/sf-mark.webp" alt="" width={64} height={64} draggable={false} aria-hidden="true" />
      <b aria-hidden="true">{label}</b>
    </span>
  );
}
