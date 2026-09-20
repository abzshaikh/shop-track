import { forwardRef } from "react";
import { Stack as MuiStack, type StackProps as MuiStackProps } from "@mui/material";

// MUI v9's Stack dropped alignItems/justifyContent/flexWrap as direct props
// (they now must go through `sx`). This wrapper restores the more
// convenient API used throughout the app while still forwarding to sx, so
// call sites don't need to be rewritten one-by-one.
type Breakpoint = "xs" | "sm" | "md" | "lg" | "xl";
type Responsive<T> = T | Partial<Record<Breakpoint, T>>;

export interface StackProps extends MuiStackProps {
  alignItems?: Responsive<React.CSSProperties["alignItems"]>;
  justifyContent?: Responsive<React.CSSProperties["justifyContent"]>;
  flexWrap?: Responsive<React.CSSProperties["flexWrap"]>;
  gap?: Responsive<number | string>;
}

const Stack = forwardRef<HTMLDivElement, StackProps>(function Stack(
  { alignItems, justifyContent, flexWrap, gap, sx, ...rest },
  ref
) {
  const extraSx = {
    ...(alignItems ? { alignItems } : {}),
    ...(justifyContent ? { justifyContent } : {}),
    ...(flexWrap ? { flexWrap } : {}),
    ...(gap !== undefined ? { gap } : {}),
  };
  const sxArray = Array.isArray(sx) ? sx : sx ? [sx] : [];
  return <MuiStack ref={ref} sx={[extraSx, ...sxArray]} {...rest} />;
});

export default Stack;
