import { motion, useInView } from "framer-motion";
import { useRef } from "react";

const fileData = [
  { label: "FILE", value: "evidence_clip_042.mp4" },
  { label: "SOURCE", value: "Unknown" },
  { label: "INTEGRITY", value: "Unverified" },
  { label: "STATUS", value: "Awaiting Analysis" },
];

export default function FileCardSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section ref={ref} className="relative flex min-h-screen items-center justify-center px-4 py-32">
      <motion.div
        initial={{ opacity: 0, x: 80, rotateY: 5 }}
        animate={inView ? { opacity: 1, x: 0, rotateY: 0 } : {}}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="glass-panel rounded-sm p-8 max-w-md w-full relative"
        style={{ perspective: "1000px" }}
      >
        {/* Top classification bar */}
        <div className="flex items-center justify-between mb-6">
          <span className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground uppercase">
            Classified // Forensic Evidence
          </span>
          <motion.div
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="flex items-center gap-2"
          >
            <div className="h-2 w-2 rounded-full bg-crimson" />
            <span className="font-mono text-[10px] tracking-widest text-crimson uppercase">
              Pending
            </span>
          </motion.div>
        </div>

        {/* File data rows */}
        <div className="space-y-3">
          {fileData.map((row, i) => (
            <motion.div
              key={row.label}
              initial={{ opacity: 0, x: 20 }}
              animate={inView ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.3 + i * 0.15 }}
              className="flex items-baseline gap-4 border-b border-border/30 pb-2"
            >
              <span className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground w-24 shrink-0">
                {row.label}:
              </span>
              <span className="font-mono text-sm text-foreground">
                {row.value}
              </span>
            </motion.div>
          ))}
        </div>

        {/* Corner accents */}
        <div className="absolute top-0 left-0 w-4 h-4 border-t border-l border-crimson/40" />
        <div className="absolute top-0 right-0 w-4 h-4 border-t border-r border-crimson/40" />
        <div className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-crimson/40" />
        <div className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-crimson/40" />
      </motion.div>
    </section>
  );
}
