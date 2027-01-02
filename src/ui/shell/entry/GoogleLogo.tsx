import { GOOGLE_LOGO } from '../../theme/googleLogo'

/** Google's own logo, whole and in its own colors, as its rules for a sign-in button ask. */
export function GoogleLogo({ size }: { readonly size: number }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" width={size} height={size} className="shrink-0">
      {GOOGLE_LOGO.map((part) => (
        <path key={part.fill} fill={part.fill} d={part.d} />
      ))}
    </svg>
  )
}
