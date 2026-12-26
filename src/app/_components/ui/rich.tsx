import { inkPieces } from "../../../lib/emoji";
import { openMojiUrl } from "../../../lib/openmoji";

/** Text as people wrote it, with OpenMoji drawings where available. */
export function Rich({ text }: { text: string }) {
  return inkPieces(text).map((piece, i) =>
    piece.code ? (
      <span key={i} data-testid="ink" className="ink" style={{ "--ink": `url(${openMojiUrl(piece.code)})` } as React.CSSProperties}>
        {/* Invisible, but still what gets copied and read out. */}
        <span className="opacity-0">{piece.text}</span>
      </span>
    ) : (
      piece.text
    ),
  );
}
