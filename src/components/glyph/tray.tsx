type Props = { className?: string };

// The 📤 and 📥 drawings with their arrows made bigger (the emoji's own are small at button size). Edged with light on a dark surface, as the emoji are.
const Tray = ({ arrow, fill, mono, className }: Props & { arrow: string; fill: string; mono?: boolean }) => mono ? (
  // One colour, the text's own, for a menu where nothing else has any.
  <svg viewBox="0 0 72 72" aria-hidden className={className ?? "size-5"} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round">
    <path d="M61,42.1886v10.7401c0,1.711-1.3914,3.0922-3.0922,3.0922h-43.908c-1.6569,0-3-1.3431-3-3V42.0964c0-1.6569,1.3431-3,3-3h5.4067 c1.1204,0,2.2273,0.523,2.7865,1.4938c0.5049,0.8765,1.4431,1.4643,2.5154,1.4643l11.2863,0.0103l11.2864-0.0103 c1.0722,0,2.0104-0.5878,2.5154-1.4643c0.5593-0.9708,1.6662-1.4938,2.7865-1.4938h5.3248C59.6086,39.0964,61,40.4776,61,42.1886z" />
    <path d={arrow} transform="translate(35.5 28) scale(2.1) translate(-35.5 -28)" strokeWidth={3.5 / 2.1} />
  </svg>
) : (
  <svg viewBox="0 0 72 72" aria-hidden className={className ?? "size-[1.5em]"} stroke="#000" strokeWidth="2" strokeLinejoin="round" style={{ filter: "drop-shadow(0 0 1px light-dark(transparent, rgb(255 255 255 / 0.85)))" }}>
    <path d="M61,42.1886v10.7401c0,1.711-1.3914,3.0922-3.0922,3.0922h-43.908c-1.6569,0-3-1.3431-3-3V42.0964c0-1.6569,1.3431-3,3-3h5.4067 c1.1204,0,2.2273,0.523,2.7865,1.4938c0.5049,0.8765,1.4431,1.4643,2.5154,1.4643l11.2863,0.0103l11.2864-0.0103 c1.0722,0,2.0104-0.5878,2.5154-1.4643c0.5593-0.9708,1.6662-1.4938,2.7865-1.4938h5.3248C59.6086,39.0964,61,40.4776,61,42.1886z"  fill="#d0cfce" />
    <path d={arrow} fill={fill} transform="translate(35.5 28) scale(1.6) translate(-35.5 -28)" strokeWidth={2 / 1.6} />
  </svg>
);
/** Export: an arrow rising out of a tray. */
export const ExportGlyph = (p: Props & { mono?: boolean }) => <Tray {...p} arrow="M41.0031,26.1404h-1.5889 c-0.5519,0-0.9994,0.4474-0.9994,0.9994v4.4112c0,0.5519-0.4474,0.9994-0.9994,0.9994h-4.3313 c-0.5519,0-0.9994-0.4474-0.9994-0.9994v-4.4112c0-0.5519-0.4474-0.9994-0.9994-0.9994h-1.5788 c-0.8109,0-1.2842-0.9149-0.8157-1.5768l5.7482-8.1208 c0.3983-0.5627,1.2331-0.5627,1.6314,0l5.7482,8.1208 C42.2873,25.2255,41.814,26.1404,41.0031,26.1404z" fill="#92D3F5" />;
/** Import: an arrow falling into a tray. */
export const ImportGlyph = (p: Props & { mono?: boolean }) => <Tray {...p} arrow="M29.5067,22.4308h1.5889 c0.5519,0,0.9994-0.4474,0.9994-0.9994v-4.4112c0-0.5519,0.4474-0.9994,0.9994-0.9994h4.3313c0.5519,0,0.9994,0.4474,0.9994,0.9994 v4.4112c0,0.5519,0.4474,0.9994,0.9994,0.9994h1.5788c0.8109,0,1.2842,0.9149,0.8157,1.5768l-5.7482,8.1208 c-0.3983,0.5626-1.2331,0.5626-1.6314,0l-5.7482-8.1208C28.2225,23.3457,28.6958,22.4308,29.5067,22.4308z" fill="#EA5A47" />;
