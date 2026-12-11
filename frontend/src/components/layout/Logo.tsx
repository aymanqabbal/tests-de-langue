import Image from "next/image";
// The same file is the browser tab icon
import icon from "@/app/icon.svg";
import { cx } from "@/lib/utils/cx";

/** The app's globe followed by its name. `nameClassName` can hide the name on small screens. */
export function Logo({ nameClassName }: { nameClassName?: string }) {
  return (
    <span className="flex items-center gap-2">
      <Image src={icon} alt="" width={32} height={32} />
      <span className={cx("text-lg font-semibold tracking-tight whitespace-nowrap text-blue-700", nameClassName)}>
        Tests de langue
      </span>
    </span>
  );
}
