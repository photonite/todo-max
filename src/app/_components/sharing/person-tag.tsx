"use client";
import { PeopleGlyph } from "@/app/_components/ui/glyphs";

import { Avatar } from "@/app/_components/ui/avatar";
import { AdminBadge, CrownGlyph } from "@/app/_components/ui/glyphs";

const PAPER = "#fffdf5";
/** The viewer's own tag is a warmer paper, so they can find themselves. */
const YOU_PAPER = "#ffe9a8";
const TILT = [-3, 2, -1.5, 3, -2];

/**
 * A person as a paper name tag hanging by a hook, on a board or on a todo. The owner's is larger and wears a crown.
 * `badge` sits on its corner, such as the target of someone a todo is assigned to.
 */
export function PersonTag({
  name,
  avatar,
  owner = false,
  admin = false,
  you = false,
  label,
  index = 0,
  badge,
  testId,
  expanded,
  onClick,
}: {
  name: string;
  avatar: string | null;
  owner?: boolean;
  admin?: boolean;
  you?: boolean;
  label: string;
  index?: number;
  badge?: React.ReactNode;
  testId?: string;
  expanded?: boolean;
  onClick: () => void;
}) {
  return (
    <TagShell testId={testId} label={label} expanded={expanded} onClick={onClick} index={index} paper={you ? YOU_PAPER : PAPER}>
      <Avatar name={name} url={avatar} size={owner ? 36 : 28} />
      {owner && (
        <CrownGlyph className="absolute -end-1.5 -bottom-1.5 size-5 rotate-12 drop-shadow-sm" />
      )}
      {admin && !owner && (
        <AdminBadge className="absolute -end-1.5 -bottom-1.5 size-5 rotate-12 drop-shadow-sm" />
      )}
      {badge}
    </TagShell>
  );
}

/** The paper tag and its hook, around what is on it. */
function TagShell({ children, label, index, testId, expanded, onClick, paper = PAPER, action = false }: { paper?: string; action?: boolean; children: React.ReactNode; label: string; index: number; testId?: string; expanded?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-label={label}
      aria-expanded={expanded}
      data-tooltip={label}
      onClick={onClick}
      style={{
        rotate: `${TILT[index % TILT.length]}deg`,
        backgroundColor: paper,
      }}
      className={`relative flex flex-col items-center rounded-md p-1 shadow-md ring-1 ${action ? "ring-[#3b6fd4]/50 hover:ring-2" : "ring-black/10"} motion-safe:transition hover:-translate-y-0.5 hover:rotate-0 focus-visible:-translate-y-0.5 focus-visible:outline-2`}
    >
      {/* The hook: a tab of the same paper, with a hole, whose outline carries on into the tag's. */}
      <span
        aria-hidden
        style={{ backgroundColor: paper }}
        className="absolute bottom-full start-1/2 flex h-3 w-4 -translate-x-1/2 items-center justify-center rounded-t-full shadow-[-1px_0_0_rgb(0_0_0/0.1),1px_0_0_rgb(0_0_0/0.1),0_-1px_0_rgb(0_0_0/0.1)]"
      >
        <span className="size-1.5 rounded-full bg-black/30" />
        <span
          style={{ backgroundColor: paper }}
          className="absolute inset-x-0 -bottom-0.5 h-1"
        />
      </span>
      {children}
    </button>
  );
}

/** The "add people" tag, hanging with the others on a board. */
export function AddPeopleButton({
  label,
  onClick,
  expanded,
  testId,
  index = 0,
}: {
  label: string;
  onClick: () => void;
  expanded?: boolean;
  testId?: string;
  index?: number;
}) {
  return (
    <TagShell testId={testId} label={label} expanded={expanded} onClick={onClick} index={index} paper="#e6efff" action>
      <span className="flex size-7 items-center justify-center text-[#2b55a8]">
        <PeopleGlyph className="size-5" />
      </span>
    </TagShell>
  );
}
