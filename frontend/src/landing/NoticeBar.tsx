// The line above the header: what this site is, before anything else is read.
import { Icon } from "../ui/Icon";

export function NoticeBar() {
  return (
    <div className="border-b border-white/10 bg-ink text-slate-400">
      <p className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-6 py-2 text-center text-xs">
        <Icon name="info" size={14} />
        Demonstration project. Answers come only from public FDA labels and are not medical advice.
      </p>
    </div>
  );
}
