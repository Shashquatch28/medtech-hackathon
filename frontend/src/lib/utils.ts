import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/* tailwind-merge must know the custom theme scales in globals.css, otherwise it treats
   e.g. `text-caption` (a font size) as a colour and drops it next to `text-ink`. */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["title", "section", "label", "body", "caption", "overline", "metric", "display", "headline"],
      radius: ["card"],
      shadow: ["xs", "card", "lift", "overlay", "defer"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
