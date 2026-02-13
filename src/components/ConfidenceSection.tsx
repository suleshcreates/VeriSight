import { motion, useInView } from "framer-motion";
import { useRef, useState, useEffect } from "react";

const steps = [12, 37, 64, 89, 98.4];

export default function ConfidenceSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });
  const [value, setValue] = useState(0);
  const [stepIndex, setStepIndex] = useState(-1);

  useEffect(() => {
    if (!inView) return;
    let i = 0;
    const interval = setInterval(() => {
      if (i < steps.length) {
        setStepIndex(i);
        setValue(steps[i]);
        i++;
      } else {
        clearInterval(interval);
      }
    }, 800);
    return () => clearInterval(interval);
  }, [inView]);

  const glowIntensity = value / 100;

  return (
    <section ref={ref} className="relative flex min-h-screen flex-col items-center justify-center px-4 py-32">
      {/* Ambient red glow that intensifies */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
        style={{
          background: `radial-gradient(circle at center, hsla(0, 100%, 50%, ${glowIntensity * 0.08}) 0%, transparent 60%)`,
        }}
      />

      <div className="relative z-10 flex flex-col items-center gap-8">
        <p className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground">
          CONFIDENCE ANALYSIS
        </p>

        {/* Confidence value */}
        <motion.div
          className="relative flex items-center justify-center"
        >
          <motion.span
            key={value}
            initial={{ scale: 1.1, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="font-display text-8xl font-bold tracking-tight text-foreground sm:text-9xl"
          >
            {value}
            <span className="text-4xl text-muted-foreground">%</span>
          </motion.span>
        </motion.div>

        {/* Progress bar */}
        <div className="h-px w-64 bg-border relative overflow-hidden">
          <motion.div
            animate={{ width: `${value}%` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="absolute inset-y-0 left-0 bg-crimson"
          />
        </div>

        {/* Heartbeat pulse */}
        {inView && (
          <motion.div
            animate={{
              scale: [1, 1.15, 1],
              opacity: [0.3, 0.6, 0.3],
            }}
            transition={{
              duration: Math.max(0.4, 2 - glowIntensity * 1.5),
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="h-3 w-3 rounded-full bg-crimson"
          />
        )}
      </div>
    </section>
  );
}
