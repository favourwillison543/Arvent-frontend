/**
 * A stand-in portrait for a guest.
 *
 * Arvent never stores guest photos, so a guest list drawn with initials reads as
 * an empty state even when forty people have replied. This draws a small,
 * abstract portrait instead — backdrop, shoulders, skin, hair and one of four
 * cuts — and picks every one of those from the guest's name. The same guest
 * always gets the same face, the strip of them reads like a row of photos, and
 * nothing pretends to be a real person.
 *
 * The colours come from a plain string hash, never from `Math.random`, so the
 * server and the browser draw the identical portrait: an avatar that flipped
 * after hydration would flash the whole list.
 */

const BACKDROPS = [
  "#d9c6b3",
  "#c6d3e4",
  "#e2ced1",
  "#cfdec6",
  "#e5d8bc",
  "#d4cde3",
  "#c7dcdf",
  "#e3cec3",
];

const SKINS = [
  "#f1c9a5",
  "#e3b08a",
  "#c98f63",
  "#a9714c",
  "#82573c",
  "#63412d",
  "#f7d9c1",
  "#d9a077",
];

const SHIRTS = [
  "#2e3a4b",
  "#584636",
  "#6b3a3a",
  "#32503e",
  "#3c3c5a",
  "#775a3d",
  "#26434f",
  "#493a51",
];

const HAIRS = [
  "#2a211a",
  "#3c2a1e",
  "#161312",
  "#58391f",
  "#77502e",
  "#231c17",
  "#4b3223",
  "#100f0e",
];

function hashName(value: string): number {
  let hash = 7;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) % 2147483647;
  }

  return hash;
}

function pick<T>(list: readonly T[], value: number): T {
  return list[value % list.length];
}

export function GuestAvatar({
  name,
  size = 48,
  className,
  /** When given, the portrait is announced with this name instead of ignored. */
  label,
}: {
  name: string;
  size?: number;
  className?: string;
  label?: string;
}) {
  const seed = hashName(name.trim() || "guest");

  const backdrop = pick(BACKDROPS, seed);
  const skin = pick(SKINS, Math.floor(seed / 3));
  const hair = pick(HAIRS, Math.floor(seed / 7));
  const shirt = pick(SHIRTS, Math.floor(seed / 11));

  /* Four cuts: a close crop, long hair, a bun, a cap. Colour already differs
     per guest; the cut is what stops the row from reading as one filter. */
  const cut = Math.floor(seed / 13) % 4;

  return (
    <span
      className={["inline-block shrink-0 overflow-hidden rounded-full", className]
        .filter(Boolean)
        .join(" ")}
      style={{ width: size, height: size }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <svg viewBox="0 0 64 64" className="size-full" focusable="false">
        <rect width="64" height="64" fill={backdrop} />
        {/* The light a portrait is usually shot against, so the disc is not flat. */}
        <circle cx="32" cy="23" r="22" fill="#ffffff" opacity="0.18" />

        <path d="M4 64c0-13 12.6-19 28-19s28 6 28 19z" fill={shirt} />

        <rect x="27.5" y="31" width="9" height="16" rx="4.5" fill={skin} opacity="0.92" />

        {cut === 1 && (
          <>
            <rect x="19" y="21" width="6.5" height="22" rx="3.2" fill={hair} />
            <rect x="38.5" y="21" width="6.5" height="22" rx="3.2" fill={hair} />
          </>
        )}

        {cut === 2 && <circle cx="32" cy="10.5" r="5.2" fill={hair} />}

        <ellipse cx="32" cy="26" rx="11.6" ry="12.4" fill={skin} />

        {/* The hair is the top half of the head, so it sits on the face instead
            of floating above it. */}
        <path d="M20.4 26a11.6 11.6 0 0 1 23.2 0z" fill={hair} />

        {cut === 3 && (
          <path d="M31 21.4h13.6a2.7 2.7 0 0 1 0 5.4H31z" fill={hair} opacity="0.92" />
        )}

        <ellipse cx="27.8" cy="29" rx="1.25" ry="1.5" fill="#2a211a" opacity="0.78" />
        <ellipse cx="36.2" cy="29" rx="1.25" ry="1.5" fill="#2a211a" opacity="0.78" />
        <path
          d="M29.4 32.8q2.6 1.7 5.2 0"
          stroke="#7d4a34"
          strokeWidth="1.2"
          strokeLinecap="round"
          fill="none"
          opacity="0.45"
        />
      </svg>
    </span>
  );
}

export default GuestAvatar;
