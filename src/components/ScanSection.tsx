import { motion, useInView } from "framer-motion";
import { useRef, useState, useEffect } from "react";

const scanStages = [
  "Metadata extraction",
  "Pixel structure analysis",
  "Neural signature mapping",
];

const terminalLogs = [
  "[AI] Extracting frame signatures...",
  "[AI] Comparing texture clusters...",
  "[AI] Searching generative fingerprints...",
  "[AI] Cross-referencing known models...",
  "[AI] Isolating compression artifacts...",
];

export default function ScanSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });
  const [activeStage, setActiveStage] = useState(-1);
  const [logIndex, setLogIndex] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const interval = setInterval(() => {
      setActiveStage((p) => (p < scanStages.length - 1 ? p + 1 : p));
    }, 1200);
    return () => clearInterval(interval);
  }, [inView]);

  useEffect(() => {
    if (!inView) return;
    const interval = setInterval(() => {
      setLogIndex((p) => (p < terminalLogs.length - 1 ? p + 1 : p));
    }, 1500);
    return () => clearInterval(interval);
  }, [inView]);

  return (
    <section id="scan" ref={ref} className="relative flex min-h-screen items-center justify-center px-4 py-32">
      <div className="flex flex-col lg:flex-row gap-8 max-w-4xl w-full items-start">
        {/* File card with scan overlay */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={inView ? { opacity: 1, scale: 1 } : {}}
          transition={{ duration: 0.6 }}
          className="glass-panel rounded-sm p-8 flex-1 relative overflow-hidden"
        >
          {/* Scan beam */}
          {inView && (
            <motion.div
              animate={{ y: ["-100%", "400%"] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
              className="absolute inset-x-0 h-8 scan-line pointer-events-none z-10"
            />
          )}

          <p className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground mb-6">
            SCAN IN PROGRESS
          </p>

          <div className="space-y-4">
            {scanStages.map((stage, i) => (
              <motion.div
                key={stage}
                initial={{ opacity: 0.3 }}
                animate={i <= activeStage ? { opacity: 1 } : {}}
                className="flex items-center gap-3"
              >
                <motion.div
                  animate={i <= activeStage ? { backgroundColor: "hsl(0, 72%, 51%)" } : {}}
                  className="h-1.5 w-1.5 rounded-full bg-muted-foreground"
                />
                <span className={`font-mono text-sm ${i <= activeStage ? "text-foreground" : "text-muted-foreground"}`}>
                  {stage}
                </span>
                {i <= activeStage && i === activeStage && (
                  <motion.span
                    animate={{ opacity: [0, 1, 0] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="font-mono text-xs text-crimson"
                  >
                    ▍
                  </motion.span>
                )}
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Terminal log panel */}
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={inView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="glass-panel rounded-sm p-6 flex-1 min-h-[200px]"
        >
          <div className="flex items-center gap-2 mb-4">
            <div className="h-2 w-2 rounded-full bg-crimson pulse-red" />
            <span className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground">
              SYSTEM LOG
            </span>
          </div>
          <div className="space-y-2">
            {terminalLogs.slice(0, logIndex + 1).map((log, i) => (
              <motion.p
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3 }}
                className="font-mono text-xs text-terminal/80"
              >
                {log}
              </motion.p>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
