import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const bootLines = [
  { text: "[BOOTING VERISIGHT FORENSIC ENGINE...]", delay: 1200 },
  { text: "[AUTHORIZATION VERIFIED]", delay: 2800 },
  { text: "[FORENSIC MODULE ONLINE]", delay: 3800 },
];

export default function HeroSection() {
  const [showLine, setShowLine] = useState(false);
  const [visibleLines, setVisibleLines] = useState<number[]>([]);
  const [showHeadline, setShowHeadline] = useState(false);
  const [showSub, setShowSub] = useState(false);
  const [showCta, setShowCta] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setShowLine(true), 800);
    const timers = bootLines.map((line, i) =>
      setTimeout(() => setVisibleLines((prev) => [...prev, i]), line.delay)
    );
    const t2 = setTimeout(() => setShowHeadline(true), 4000);
    const t3 = setTimeout(() => setShowSub(true), 4800);
    const t4 = setTimeout(() => setShowCta(true), 5500);
    return () => {
      clearTimeout(t1);
      timers.forEach(clearTimeout);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, []);

  return (
    <section id="hero" className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-transparent px-4">
      {/* HUD Corners */}
      <div className="absolute top-10 left-10 w-32 h-32 opacity-20 pointer-events-none">
        <div className="hud-corner hud-corner-tl w-8 h-8" />
        <div className="absolute top-2 left-2 font-mono text-[8px] tracking-[0.2em] text-crimson">SECURE_LINK_ON</div>
      </div>
      <div className="absolute top-10 right-10 w-32 h-32 opacity-20 pointer-events-none">
        <div className="hud-corner hud-corner-tr w-8 h-8" />
        <div className="absolute top-2 right-2 font-mono text-[8px] tracking-[0.2em] text-crimson">X_COORD: 102.3</div>
      </div>
      <div className="absolute bottom-10 left-10 w-32 h-32 opacity-20 pointer-events-none">
        <div className="hud-corner hud-corner-bl w-8 h-8" />
        <div className="absolute bottom-2 left-2 font-mono text-[8px] tracking-[0.2em] text-crimson">ENCRYPTION: AES-256</div>
      </div>
      <div className="absolute bottom-10 right-10 w-32 h-32 opacity-20 pointer-events-none">
        <div className="hud-corner hud-corner-br w-8 h-8" />
        <div className="absolute bottom-2 right-2 font-mono text-[8px] tracking-[0.2em] text-crimson">MODEL_v4.2.1-STABLE</div>
      </div>

      {/* Red horizontal line */}
      <AnimatePresence>
        {showLine && (
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="absolute left-1/2 top-1/2 h-px w-64 -translate-x-1/2 -translate-y-1/2 bg-crimson origin-center opacity-40"
            style={{ marginTop: "-120px" }}
          />
        )}
      </AnimatePresence>

      {/* Boot text - Moved higher up to avoid overlap */}
      <div className="absolute left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1.5 pointer-events-none z-0">
        {bootLines.map((line, i) => (
          <AnimatePresence key={i}>
            {visibleLines.includes(i) && (
              <motion.p
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 0.5, x: 0 }} // Lower opacity to be subtle background
                transition={{ duration: 0.3 }}
                className="font-mono text-[10px] tracking-[0.4em] text-crimson/60 uppercase"
              >
                {line.text}
              </motion.p>
            )}
          </AnimatePresence>
        ))}
      </div>

      {/* Headline - Added Backdrop Blur */}
      <div className="relative z-20 flex flex-col items-center gap-6 mt-16">
        <AnimatePresence>
          {showHeadline && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: "circOut" }}
              className="flex flex-col items-center relative"
            >
              <div className="absolute inset-0 bg-background/80 blur-3xl -z-10 scale-150 rounded-full" />
              <h1 className="font-display text-5xl font-black tracking-tighter text-foreground sm:text-8xl glitch-text text-center italic relative">
                VERISIGHT
              </h1>
              <div className="h-px w-full bg-gradient-to-r from-transparent via-crimson to-transparent opacity-50 mt-2" />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showSub && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              transition={{ duration: 0.6 }}
              className="font-mono text-[11px] tracking-[0.3em] text-muted-foreground max-w-lg text-center uppercase"
            >
              Advanced forensic intelligence for deepfake detection and neural analysis.
            </motion.p>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showCta && (
            <motion.button
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              whileHover={{ scale: 1.05, boxShadow: "0 0 30px hsla(0, 100%, 50%, 0.3)" }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                const el = document.getElementById("upload");
                if (el) el.scrollIntoView({ behavior: "smooth" });
              }}
              className="mt-6 relative group"
            >
              <div className="absolute inset-0 bg-crimson blur-lg opacity-20 group-hover:opacity-40 transition-opacity" />
              <div className="relative border border-crimson/50 bg-crimson/5 px-10 py-4 font-mono text-sm font-bold tracking-[0.4em] text-crimson transition-all group-hover:bg-crimson group-hover:text-primary-foreground">
                INITIATE SCAN
              </div>
              <div className="hud-corner hud-corner-tl" />
              <div className="hud-corner hud-corner-br" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Background Decor */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] border border-crimson/5 rounded-full pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] border border-crimson/[0.03] rounded-full pointer-events-none" />
    </section>
  );
}
