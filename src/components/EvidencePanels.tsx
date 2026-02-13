import { motion, useInView } from "framer-motion";
import { useRef } from "react";

const panels = [
  {
    title: "Artifact Signature Detected",
    description: "GAN-specific compression artifacts found in 14 key frames with 97.2% match to known synthetic patterns.",
    tag: "ARTIFACT-001",
  },
  {
    title: "Neural Fingerprint Mismatch",
    description: "Source neural architecture fingerprint does not match any registered authentic capture device signatures.",
    tag: "NEURAL-002",
  },
  {
    title: "Temporal Inconsistency",
    description: "Frame-to-frame temporal coherence deviates from natural capture by 3.7 standard deviations.",
    tag: "TEMPORAL-003",
  },
];

export default function EvidencePanels() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="evidence" ref={ref} className="relative flex min-h-screen items-center justify-center px-4 py-32">
      <div className="grid gap-6 md:grid-cols-3 max-w-5xl w-full" style={{ perspective: "1200px" }}>
        {panels.map((panel, i) => (
          <motion.div
            key={panel.tag}
            initial={{ opacity: 0, z: -100, rotateX: 8, rotateY: -4 }}
            animate={inView ? { opacity: 1, z: 0, rotateX: 0, rotateY: 0 } : {}}
            transition={{ duration: 0.7, delay: i * 0.2, ease: "easeOut" }}
            whileHover={{ rotateX: -2, rotateY: 3, scale: 1.02, transition: { duration: 0.3 } }}
            className="glass-panel rounded-sm p-6 relative cursor-default group"
            style={{ transformStyle: "preserve-3d" }}
          >
            {/* Corner accents */}
            <div className="absolute top-0 left-0 w-3 h-3 border-t border-l border-crimson/30 group-hover:border-crimson/60 transition-colors" />
            <div className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-crimson/30 group-hover:border-crimson/60 transition-colors" />

            <span className="font-mono text-[9px] tracking-[0.3em] text-crimson/60 block mb-4">
              {panel.tag}
            </span>
            <h3 className="font-display text-lg font-semibold text-foreground mb-3">
              {panel.title}
            </h3>
            <p className="font-mono text-xs leading-relaxed text-muted-foreground">
              {panel.description}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
