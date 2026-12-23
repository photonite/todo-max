// The drawn icons the app uses instead of words. A control with one has its meaning in an aria-label and a tooltip, never in visible text.
// They are 24px line drawings that take the color of the text around them.

type Props = { className?: string };

function Glyph({ className = "size-5", children, fill = "none" }: Props & { children: React.ReactNode; fill?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} fill={fill} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

export const PeopleGlyph = (p: Props) => <Glyph {...p}><circle cx="9" cy="8" r="3" /><path d="M3.5 19c.6-3.5 2.4-5 5.5-5s4.9 1.5 5.5 5M16 5.2a3 3 0 0 1 0 5.6M17 14.2c2.1.4 3.2 1.9 3.5 4.8" /></Glyph>;
export const InfoGlyph = (p: Props) => <Glyph {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.6v.2" /></Glyph>;
export const NoteGlyph = (p: Props) => <Glyph {...p}><path d="M5 5.5A1.5 1.5 0 0 1 6.5 4h11A1.5 1.5 0 0 1 19 5.5V14l-5 6H6.5A1.5 1.5 0 0 1 5 18.5z" /><path d="M19 14h-4a1 1 0 0 0-1 1v5M8.5 9h7M8.5 12.5h4" /></Glyph>;
export const CrownGlyph = ({ className = "size-5" }: Props) => (
  <svg aria-hidden viewBox="0 0 24 24" className={`${className} text-amber-500`} fill="currentColor" stroke="#7a5a00" strokeWidth="1.2" strokeLinejoin="round"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" /></svg>
);
/** The admin's badge: a knight's shield, a steel rim around a blue field. */
export const AdminBadge = ({ className = "size-5" }: Props) => (
  <svg aria-hidden viewBox="0 0 24 24" className={className} strokeLinejoin="round">
    <path d="M3.500 3c3 1 5.700 1 8.500-.6C14.800 4 17.500 4 20.500 3v8.500c0 5.200-3.600 8.700-8.500 10.500-4.900-1.800-8.500-5.300-8.500-10.500z" fill="#b4bcc7" stroke="#3d444e" strokeWidth="1.200" />
    <path d="M5.800 5.200c2.200.5 4.200.4 6.200-.6 2 1 4 1.100 6.200.6v6.300c0 3.800-2.500 6.500-6.200 8-3.700-1.500-6.200-4.200-6.200-8z" fill="#2f6cc4" />
  </svg>
);
export const ShieldGlyph = (p: Props) => <Glyph {...p}><path d="M12 3l7 3v5.5c0 4.4-2.9 8-7 9.5-4.1-1.5-7-5.1-7-9.5V6z" /><path d="M9 12l2.2 2.2L15 10" /></Glyph>;
export const ShieldOffGlyph = (p: Props) => <Glyph {...p}><path d="M12 3l7 3v5.5c0 4.4-2.9 8-7 9.5-4.1-1.5-7-5.1-7-9.5V6z" /><path d="M4 4l16 16" /></Glyph>;
export const UserMinusGlyph = (p: Props) => <Glyph {...p}><circle cx="10" cy="8" r="3.2" /><path d="M4 19c.6-3.6 2.7-5.3 6-5.3s5.4 1.7 6 5.3M16.5 9.5h5" /></Glyph>;
export const UserPlusGlyph = (p: Props) => <Glyph {...p}><circle cx="10" cy="8" r="3.2" /><path d="M4 19c.6-3.6 2.7-5.3 6-5.3s5.4 1.7 6 5.3M19 6.5v6M16 9.5h6" /></Glyph>;
export const SendGlyph = (p: Props) => <Glyph {...p}><path d="M21 3L3 10.5l7 2.5 2.5 7z" /><path d="M21 3L10 13" /></Glyph>;
export const MailGlyph = (p: Props) => <Glyph {...p}><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="M4 7l8 6 8-6" /></Glyph>;
export const LinkGlyph = (p: Props) => <Glyph {...p}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></Glyph>;
export const LinkOffGlyph = (p: Props) => <Glyph {...p}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1M4 4l16 16" /></Glyph>;
export const RefreshGlyph = (p: Props) => <Glyph {...p}><path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v4.5h-4.5" /></Glyph>;
export const CopyGlyph = (p: Props) => <Glyph {...p}><rect x="8.5" y="8.5" width="11" height="11" rx="2" /><path d="M15.5 8.5V6A2 2 0 0 0 13.5 4H6A2 2 0 0 0 4 6v7.5A2 2 0 0 0 6 15.5h2.5" /></Glyph>;
export const PlusGlyph = (p: Props) => <Glyph {...p}><path d="M12 5v14M5 12h14" /></Glyph>;
export const MinusGlyph = (p: Props) => <Glyph {...p}><path d="M5 12h14" /></Glyph>;
export const CheckGlyph = (p: Props) => <Glyph {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></Glyph>;
export const CloseGlyph = (p: Props) => <Glyph {...p}><path d="M6 6l12 12M18 6L6 18" /></Glyph>;
export const LeaveGlyph = (p: Props) => <Glyph {...p}><path d="M14 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H14M10 12h10M17 8.5l3.5 3.5-3.5 3.5" /></Glyph>;
export const PencilGlyph = (p: Props) => <Glyph {...p}><path d="M4 20l1-4.2L16.6 4.2a1.8 1.8 0 0 1 2.5 0l.7.7a1.8 1.8 0 0 1 0 2.5L8.2 19zM14.5 6.3l3.2 3.2" /></Glyph>;
/** A flat paintbrush in the logo's colours: styling. */
export const BrushGlyph = ({ className = "size-6" }: Props) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className} stroke="#111" strokeWidth=".8" strokeLinejoin="round">
    <path d="M21.600 2.400C16 3.800 11.400 7.800 9.600 12.200l2.400 2.400C16.200 12.600 20.200 8 21.600 2.400z" fill="#8a5a2c" />
    <path d="M8.400 13.400l2.600 2.600c-.2 2.700-2 4.600-5 5.100-1.200.2-2.400 0-3.400-.5 1.500-.9 2-1.900 2.200-3.100.3-1.800 1.300-3.100 3.600-4.100z" fill="#e5484d" />
  </svg>
);
/** A note with two sliders, in the logo's colours: manage this board's settings, look and people. */
export const ManageGlyph = ({ className = "size-5" }: Props) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className} strokeLinejoin="round" strokeLinecap="round" stroke="#1e2a44" strokeWidth="1.800">
    <rect x="3.500" y="3.500" width="17" height="17" rx="3" fill="#fcd34f" />
    <path d="M7.500 9h9M7.500 15h9" fill="none" />
    <circle cx="14" cy="9" r="2" fill="#e5484d" />
    <circle cx="10" cy="15" r="2" fill="#2fa8e0" />
  </svg>
);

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
/** Search and filter in one: a magnifier with the narrowing lines of a filter inside its lens. */
export const FindGlyph = (p: Props) => <Glyph {...p}><circle cx="10.500" cy="10.500" r="7" /><path d="M15.700 15.700L20.500 20.500" /><path d="M7.500 8.500h6M8.700 11h3.600M9.800 13.500h1.400" /></Glyph>;
export const SearchGlyph = (p: Props) => <Glyph {...p}><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5" /></Glyph>;
/** An arrow back, turned round for a right-to-left language. */
export const BackGlyph = ({ className = "size-5" }: Props) => <Glyph className={`${className} rtl:-scale-x-100`}><path d="M19 12H5M11 6l-6 6 6 6" /></Glyph>;
/** More actions: three dots. */
export const MoreGlyph = (p: Props) => <Glyph {...p} fill="currentColor"><circle cx="5.500" cy="12" r="1.600" /><circle cx="12" cy="12" r="1.600" /><circle cx="18.500" cy="12" r="1.600" /></Glyph>;
/** Every board: four small boards in a grid. */
export const AllBoardsGlyph = (p: Props) => <Glyph {...p}><rect x="4" y="4" width="6.500" height="6.500" rx="1.600" /><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.600" /><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.600" /><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.600" /></Glyph>;
/** One board: a note with a pin. */
export const OneBoardGlyph = (p: Props) => <Glyph {...p}><rect x="5" y="5" width="14" height="14" rx="2.500" /><circle cx="12" cy="10" r="1.800" /><path d="M12 12v4" /></Glyph>;
