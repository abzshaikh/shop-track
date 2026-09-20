// Shared motion primitives — every page composes these instead of hand-rolling
// its own animation, which is what keeps entrance/hover/feedback motion
// feeling like one consistent system across the app rather than a grab-bag.
//
// Every primitive here respects prefers-reduced-motion: framer-motion's
// useReducedMotion() hook reads that media query, and when it's on we drop
// straight to the animation's end state instead of just speeding it up —
// the CSS-level override in index.css only shortens duration, this removes
// motion outright for anything driven from JS (framer-motion ignores CSS
// transition-duration).
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Box, Typography, type SxProps, type Theme } from "@mui/material";
import Stack from "./Stack";

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/** Fade + rise entrance for a single block. Use for page headers, hero cards, anything above the fold that should announce itself once on mount. */
export function Reveal({
  children,
  delay = 0,
  y = 14,
  sx,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  sx?: SxProps<Theme>;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <Box
      component={motion.div}
      initial={reduceMotion ? undefined : { opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: EASE_OUT }}
      sx={sx}
    >
      {children}
    </Box>
  );
}

const staggerContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
};

const staggerItem: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } },
};

/** Wrap a list/grid of children in <StaggerGroup><StaggerItem>...</StaggerItem></StaggerGroup> for a cascading reveal instead of everything popping in at once. */
export function StaggerGroup({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return <Box sx={sx}>{children}</Box>;
  return (
    <Box component={motion.div} variants={staggerContainer} initial="hidden" animate="show" sx={sx}>
      {children}
    </Box>
  );
}

export function StaggerItem({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return <Box sx={sx}>{children}</Box>;
  return (
    <Box component={motion.div} variants={staggerItem} sx={sx}>
      {children}
    </Box>
  );
}

/** A motion-enabled div that lifts slightly on hover/tap — use around clickable cards (quick actions, list rows acting as links). */
export function HoverLift({
  children,
  sx,
  onClick,
}: {
  children: ReactNode;
  sx?: SxProps<Theme>;
  onClick?: () => void;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <Box
      component={motion.div}
      whileHover={reduceMotion ? undefined : { y: -3 }}
      whileTap={reduceMotion ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.18, ease: EASE_OUT }}
      onClick={onClick}
      sx={sx}
    >
      {children}
    </Box>
  );
}

/** Animated count-up for currency/number stats — draws the eye to changing values without a jarring jump-cut. */
export function AnimatedNumber({
  value,
  format,
  duration = 0.8,
}: {
  value: number;
  format: (v: number) => string;
  duration?: number;
}) {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(reduceMotion ? value : 0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(value);
      return;
    }
    const start = performance.now();
    const from = display;
    const to = value;
    const durationMs = duration * 1000;

    function tick(now: number) {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + (to - from) * eased);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduceMotion]);

  return <>{format(display)}</>;
}

/** Consistent page header: eyebrow-less title + subtitle + optional trailing action, with a reveal-on-mount. Used at the top of every page for a unified rhythm. */
export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Reveal>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={1.5}
        sx={{ mb: { xs: 3, sm: 4 } }}
      >
        <Box>
          <Typography variant="h5" fontWeight={800} sx={{ letterSpacing: "-0.01em" }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {action && <Box sx={{ width: { xs: "100%", sm: "auto" } }}>{action}</Box>}
      </Stack>
    </Reveal>
  );
}
