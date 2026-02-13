import { motion, useInView } from "framer-motion";
import { useRef } from "react";

const footerLinks = [
    { label: "Documentation", href: "#" },
    { label: "API Access", href: "#" },
    { label: "Security", href: "#" },
    { label: "Contact", href: "#" },
];

export default function Footer() {
    const ref = useRef(null);
    const inView = useInView(ref, { once: true, margin: "-50px" });

    return (
        <footer ref={ref} className="relative border-t border-border/30 bg-background">
            <motion.div
                initial={{ opacity: 0 }}
                animate={inView ? { opacity: 1 } : {}}
                transition={{ duration: 0.8 }}
                className="max-w-6xl mx-auto px-6 py-12"
            >
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8 py-10 relative">
                    <div className="hud-corner hud-corner-tl w-4 h-4" />
                    <div className="hud-corner hud-corner-tr w-4 h-4 invisible md:visible" />

                    {/* Brand */}
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-3">
                            <div className="relative h-6 w-6 flex items-center justify-center">
                                <div className="absolute inset-0 rounded-sm border border-crimson/30" />
                                <div className="h-1.5 w-1.5 rounded-full bg-crimson pulse-red" />
                            </div>
                            <span className="font-display text-sm font-black tracking-[0.4em] text-foreground uppercase italic">
                                VERISIGHT
                            </span>
                        </div>
                        <p className="font-mono text-[10px] tracking-wide text-muted-foreground/60 max-w-xs uppercase">
                            AI-powered forensic intelligence for synthetic media detection.
                            Protecting digital integrity.
                        </p>
                    </div>

                    {/* Links */}
                    <div className="flex items-center gap-6">
                        {footerLinks.map((link) => (
                            <a
                                key={link.label}
                                href={link.href}
                                className="font-mono text-[9px] tracking-[0.2em] text-muted-foreground/50 hover:text-crimson transition-all duration-300 uppercase hover:tracking-[0.3em]"
                            >
                                {link.label}
                            </a>
                        ))}
                    </div>
                </div>

                {/* Bottom bar */}
                <div className="mt-4 pt-6 border-t border-crimson/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <span className="font-mono text-[8px] tracking-[0.2em] text-muted-foreground/40 font-bold">
                        © {new Date().getFullYear()} SPECTRAX TECHNOLOGIES // FORENSIC_INTEL_UNIT
                    </span>
                    <div className="flex items-center gap-3">
                        <div className="h-1 w-1 rounded-full bg-emerald-500/60 shadow-[0_0_5px_#10b981]" />
                        <span className="font-mono text-[8px] tracking-[0.2em] text-muted-foreground/40 font-bold uppercase">
                            ENGINE v4.2.1 // NODE_STATUS: OPERATIONAL
                        </span>
                    </div>
                </div>
            </motion.div>

            {/* Ambient glow */}
            <div className="pointer-events-none absolute bottom-0 left-1/2 h-32 w-64 -translate-x-1/2 rounded-full bg-crimson/3 blur-[80px]" />
        </footer>
    );
}
