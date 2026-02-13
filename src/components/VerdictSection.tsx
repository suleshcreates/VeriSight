import { motion, useInView } from "framer-motion";
import { useRef, useState, useEffect } from "react";

export default function VerdictSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });
  const [glitched, setGlitched] = useState(false);
  const [showVerdict, setShowVerdict] = useState(false);
  const [showRipple, setShowRipple] = useState(false);

  useEffect(() => {
    if (!inView) return;
    const t1 = setTimeout(() => setGlitched(true), 400);
    const t2 = setTimeout(() => {
      setGlitched(false);
      setShowVerdict(true);
      setShowRipple(true);
    }, 550);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [inView]);

  return (
    <section ref={ref} className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-32">
      {/* Glitch overlay */}
      {glitched && (
        <div className="pointer-events-none absolute inset-0 flicker bg-background z-20" />
      )}

      {/* Ripple */}
      {showRipple && (
        <motion.div
          initial={{ scale: 0, opacity: 0.5 }}
          animate={{ scale: 6, opacity: 0 }}
          transition={{ duration: 2, ease: "easeOut" }}
          className="pointer-events-none absolute h-32 w-32 rounded-full border border-crimson/40"
        />
      )}

      <div className="relative z-10 flex flex-col items-center gap-6">
        {showVerdict && (
          <>
            <motion.h2
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="font-display text-4xl font-bold tracking-tight sm:text-6xl lg:text-7xl text-gradient-crimson text-center"
            >
              MANIPULATION CONFIRMED.
            </motion.h2>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.8 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="font-mono text-sm tracking-widest text-muted-foreground"
            >
              Confidence: 98.4%
            </motion.p>
          </>
        )}
      </div>
    </section>
  );
}
