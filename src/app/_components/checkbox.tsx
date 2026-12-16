/**
 * A hand-drawn square that gets a pen tick when checked. The native input stays underneath,
 * invisible but real, so clicks, the keyboard and screen readers work as usual.
 */
export function Checkbox({ size = 26, ...props }: { size?: number } & Omit<React.ComponentProps<"input">, "type" | "size" | "className">) {
  return (
    <span className="ink-check relative inline-block shrink-0" style={{ width: size, height: size }}>
      <input type="checkbox" {...props} className="absolute inset-0 m-0 cursor-pointer appearance-none rounded-md" />
      <svg aria-hidden viewBox="0 0 32 32" className="pointer-events-none absolute inset-0 size-full overflow-visible" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6.5 7.2C12 6.1 19.5 6.6 25.8 6c.9 6.1.2 12.900.8 19.400-6.200.9-13.300.2-19.800.8C5.900 19.800 6.800 13.400 5.900 6.400" strokeWidth="2.200" />
        <path className="tick" pathLength={1} d="M9.5 16.5c2.4 2.2 4 4.6 5.3 7.2C19.4 14.6 24.6 7.8 31 1.5" strokeWidth="3.4" />
      </svg>
    </span>
  );
}
