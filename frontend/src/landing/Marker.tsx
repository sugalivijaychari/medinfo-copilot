// A numbered marker that ties a spot in the product picture to its explanation under the picture.
export function Marker({ n }: { n: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-500 align-middle text-[11px] font-bold text-white ring-4 ring-teal-500/15"
    >
      {n}
    </span>
  );
}
