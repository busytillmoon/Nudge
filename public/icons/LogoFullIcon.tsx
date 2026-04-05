type IconProps = {
  /** Kept for backwards compatibility — ignored now that the logo is an asset SVG. */
  color?: string;
  width?: string | number;
  height?: string | number;
  className?: string;
  "aria-hidden"?: boolean;
  "aria-label"?: string;
  role?: string;
};

/**
 * Nudge wordmark + icon. Ships two prerendered SVG assets (light and dark theme)
 * and swaps between them via the Tailwind `dark:` variant so the logo always has
 * the right contrast against the current background.
 */
const LogoFullIcon: React.FC<IconProps> = ({
  width = "104",
  height = "36",
  color: _color,
  className,
  "aria-hidden": ariaHidden,
  "aria-label": ariaLabel,
}) => {
  const widthNum = typeof width === "number" ? width : Number.parseFloat(width);
  const heightNum = typeof height === "number" ? height : Number.parseFloat(height);
  const safeWidth = Number.isFinite(widthNum) ? widthNum : 104;
  const safeHeight = Number.isFinite(heightNum) ? heightNum : 36;

  return (
    <span
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "center",
        width: safeWidth,
        height: safeHeight,
      }}
      role={ariaHidden ? undefined : "img"}
      aria-hidden={ariaHidden}
      aria-label={ariaHidden ? undefined : ariaLabel ?? "Nudge"}
    >
      <img
        src="/icons/nudge/nudge-36-light.svg"
        alt=""
        aria-hidden="true"
        width={safeWidth}
        height={safeHeight}
        className="block h-full w-full object-contain dark:hidden"
      />
      <img
        src="/icons/nudge/nudge-36-dark.svg"
        alt=""
        aria-hidden="true"
        width={safeWidth}
        height={safeHeight}
        className="hidden h-full w-full object-contain dark:block"
      />
    </span>
  );
};

export default LogoFullIcon;
