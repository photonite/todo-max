import { inkPieces } from "@/lib/emoji";

/** Text as people wrote it, with the emoji we have drawings for drawn. */
export function Rich({ text }: { text: string }) {
  return inkPieces(text).map((piece, i) =>
    piece.code ? (
      <span key={i} data-testid="ink" className="ink" style={{ "--ink": `url(/emoji/${piece.code}.svg)` } as React.CSSProperties}>
        {/* Invisible, but still what gets copied and read out. */}
        <span className="opacity-0">{piece.text}</span>
      </span>
    ) : (
      piece.text
    ),
  );
}
