// The small line icons beside each entry of the navigation.
const PATHS = {
  overview: "M4 5h7v6H4zM13 5h7v4h-7zM13 11h7v8h-7zM4 13h7v6H4z",
  chat: "M5 5h14v10H10l-5 4z",
  queue: "M4 13l2.5-8h11L20 13v6H4zM4 13h5l1 2h4l1-2h5",
  audit: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  library: "M5 4h5v16H5zM10 4h4v16h-4zM15.5 6.5l3.5-1 3 13-3.5 1z",
  code: "M9 8l-4 4 4 4M15 8l4 4-4 4",
  slides: "M4 5h16v10H4zM12 15v4M8 19h8",
  external: "M10 6H6v12h12v-4M13 5h6v6M19 5l-8 8",
} as const;

export type NavIconName = keyof typeof PATHS;

export function NavIcon({ name, className = "h-4 w-4" }: { name: NavIconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
