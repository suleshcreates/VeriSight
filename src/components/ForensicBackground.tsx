import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

export default function ForensicBackground() {
    const containerRef = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({
        target: containerRef,
        offset: ["start start", "end end"],
    });

    const y1 = useTransform(scrollYProgress, [0, 1], ["0%", "20%"]);
    const y2 = useTransform(scrollYProgress, [0, 1], ["0%", "-10%"]);

    return (
        <div ref={containerRef} className="fixed inset-0 -z-10 bg-background overflow-hidden">
            {/* Base Grid */}
            <div className="absolute inset-0 neural-grid opacity-20" />

            {/* Parallax Layer 1: Data points */}
            <motion.div style={{ y: y1 }} className="absolute inset-0 opacity-10">
                {[...Array(20)].map((_, i) => (
                    <div
                        key={i}
                        className="absolute h-1 w-1 bg-crimson rounded-full"
                        style={{
                            top: `${Math.random() * 100}%`,
                            left: `${Math.random() * 100}%`,
                        }}
                    />
                ))}
            </motion.div>

            {/* Parallax Layer 2: Geometric Accents */}
            <motion.div style={{ y: y2 }} className="absolute inset-0 overflow-hidden">
                <svg className="absolute w-full h-full opacity-[0.03]">
                    <pattern id="hexagons" width="100" height="173.2" patternUnits="userSpaceOnUse" patternTransform="scale(1.5)">
                        <path d="M50 0 L100 28.8 L100 86.6 L50 115.4 L0 86.6 L0 28.8 Z" fill="none" stroke="currentColor" strokeWidth="1" />
                    </pattern>
                    <rect width="100%" height="100%" fill="url(#hexagons)" className="text-crimson" />
                </svg>
            </motion.div>

            {/* Ambient Vignette */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,hsl(var(--background))_80%)]" />

            {/* Top Scan Line Animation */}
            <motion.div
                animate={{ y: ["0vh", "100vh"] }}
                transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                className="absolute inset-x-0 h-px bg-crimson/10 shadow-[0_0_10px_rgba(220,38,38,0.3)] z-0"
            />
        </div>
    );
}
