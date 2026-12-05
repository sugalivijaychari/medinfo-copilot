// The product's mark: a plus sign on the accent colour.
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <div className="flex items-center justify-center rounded-lg bg-accent text-white" style={{ width: size, height: size }}>
      <svg viewBox="0 0 24 24" style={{ width: size / 2, height: size / 2 }} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </div>
  );
}
