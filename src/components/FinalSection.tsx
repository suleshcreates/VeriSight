import { motion, useInView } from "framer-motion";
import { useRef } from "react";

export default function FinalSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section ref={ref} className="relative flex min-h-[70vh] flex-col items-center justify-center px-4 py-32">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.8 }}
        className="flex flex-col items-center gap-8 text-center max-w-lg"
      >
        <p className="font-display text-xl leading-relaxed text-foreground/70 sm:text-2xl">
          Synthetic deception is accelerating.
          <br />
          <span className="text-foreground">Detection must evolve faster.</span>
        </p>

        <motion.button
          whileHover={{ scale: 1.05, boxShadow: "0 0 40px hsla(0, 100%, 50%, 0.25)" }}
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            const el = document.getElementById("upload");
            if (el) el.scrollIntoView({ behavior: "smooth" });
          }}
          className="border border-crimson bg-crimson/10 px-10 py-3 font-mono text-sm font-semibold tracking-[0.2em] text-crimson transition-colors hover:bg-crimson hover:text-primary-foreground"
        >
          SECURE YOUR MEDIA
        </motion.button>

        <span className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground/50">
          VERISIGHT FORENSIC ENGINE // v4.2.1
        </span>
      </motion.div>
    </section>
  );
}
