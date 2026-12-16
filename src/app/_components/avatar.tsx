"use client";

import { useState } from "react";

const BACKGROUNDS = ["#9a3412", "#9d174d", "#1d4ed8", "#166534", "#6d28d9", "#115e59"];

function initials(name: string) {
  const words = name.trim().split(/\s+/);
  return [words[0], words.length > 1 ? words[words.length - 1] : ""].map((w) => [...w][0] ?? "").join("").toUpperCase();
}

/** A person's Google photo, or their initials if there isn't one or it won't load. Decorative: show the name next to it. */
export function Avatar({ name, url, size = 28 }: { name: string; url: string | null; size?: number }) {
  const [failed, setFailed] = useState<string | null>(null);
  const style = { width: size, height: size };

  if (url && failed !== url)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- loaded straight from Google, not through our server
      <img
        src={url}
        alt=""
        referrerPolicy="no-referrer"
        data-testid="avatar-photo"
        className="shrink-0 rounded-full object-cover"
        style={style}
        onError={() => setFailed(url)}
        // An image that failed before hydration never fires onError.
        ref={(img) => {
          if (img?.complete && img.naturalWidth === 0) setFailed(url);
        }}
      />
    );

  const code = [...name].reduce((sum, c) => sum + c.codePointAt(0)!, 0);
  return (
    <span
      aria-hidden
      data-testid="avatar-initials"
      className="flex shrink-0 items-center justify-center rounded-full font-medium text-white"
      style={{ ...style, fontSize: size * 0.4, backgroundColor: BACKGROUNDS[code % BACKGROUNDS.length] }}
    >
      {initials(name)}
    </span>
  );
}
