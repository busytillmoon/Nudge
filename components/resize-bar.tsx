import { useEffect, useLayoutEffect, useRef } from "react";

type ResizeBarProps = {
  orientation?: "vertical";
  onResize: (values: { dx: number; w: number }) => void;
} & React.ComponentProps<"span">;

function ResizeBar({
  orientation = "vertical",
  onResize,
  ...props
}: ResizeBarProps) {
  void orientation;
  const isDragging = useRef<
    | {
        startX: number;
        startW: number;
      }
    | undefined
  >(undefined);
  const onResizeRef = useRef(onResize);

  useLayoutEffect(() => {
    onResizeRef.current = onResize;
  });

  useEffect(() => {
    const handleDrag = (ev: MouseEvent) => {
      if (isDragging.current == null) {
        return;
      }

      const { startW, startX } = isDragging.current;

      const dx = ev.clientX - startX;
      const newWidth = startW + dx;

      onResizeRef.current({
        dx,
        w: newWidth,
      });
    };

    const handleMouseUp = () => {
      isDragging.current = undefined;
      document.body.style.removeProperty("user-select");
      document.body.style.removeProperty("cursor");
    };

    window.addEventListener("mousemove", handleDrag);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleDrag);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  return (
    <span
      data-slot="resize-bar"
      className="absolute right-0 z-10 w-2 h-full bg-transparent translate-x-1/2 cursor-ew-resize"
      {...props}
      onClick={(ev) => {
        props.onClick?.(ev);
        if (ev.isDefaultPrevented()) {
          return;
        }

        ev.stopPropagation();
        ev.preventDefault();
      }}
      onMouseDown={(ev) => {
        props.onMouseDown?.(ev);
        if (ev.isDefaultPrevented()) {
          return;
        }
        ev.stopPropagation();

        const parentW =
          ev.currentTarget.parentElement?.getBoundingClientRect().width;
        const startX = ev.clientX;

        if (parentW == null) {
          return;
        }

        document.body.style.setProperty("user-select", "none");
        document.body.style.setProperty("cursor", "ew-resize");

        isDragging.current = {
          startW: parentW,
          startX: startX,
        };
      }}
    />
  );
}

export { ResizeBar };
