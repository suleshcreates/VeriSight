import { useEffect, useState } from "react";
import { motion, useSpring, useMotionValue } from "framer-motion";

export default function Reticle() {
    const [isVisible, setIsVisible] = useState(false);

    const cursorX = useMotionValue(-100);
    const cursorY = useMotionValue(-100);

    const springConfig = { damping: 25, stiffness: 200 };
    const springX = useSpring(cursorX, springConfig);
    const springY = useSpring(cursorY, springConfig);

    useEffect(() => {
        const moveCursor = (e: MouseEvent) => {
            cursorX.set(e.clientX);
            cursorY.set(e.clientY);
            if (!isVisible) setIsVisible(true);
        };

        window.addEventListener("mousemove", moveCursor);
        return () => window.removeEventListener("mousemove", moveCursor);
    }, [cursorX, cursorY, isVisible]);

    if (!isVisible) return null;

    return (
        <motion.div
            className="fixed top-0 left-0 pointer-events-none z-[9999] hidden lg:block"
            style={{
                x: springX,
                y: springY,
                translateX: "-50%",
                translateY: "-50%",
            }}
        >
            {/* Outer Circle */}
            <div className="relative w-8 h-8 flex items-center justify-center">
                <div className="absolute inset-0 border border-crimson/30 rounded-full" />

                {/* Inner Crosshair */}
                <div className="absolute h-[1px] w-2 bg-crimson/50 left-0" />
                <div className="absolute h-[1px] w-2 bg-crimson/50 right-0" />
                <div className="absolute w-[1px] h-2 bg-crimson/50 top-0" />
                <div className="absolute w-[1px] h-2 bg-crimson/50 bottom-0" />

                {/* Dot */}
                <div className="w-1 h-1 bg-crimson rounded-full" />
            </div>

            {/* Corner Data (Simulated) */}
            <div className="absolute left-6 top-6 flex flex-col gap-0.5 pointer-events-none">
                <span className="font-mono text-[6px] text-crimson/40 tracking-[0.2em] uppercase">POS_X: {cursorX.get().toFixed(0)}</span>
                <span className="font-mono text-[6px] text-crimson/40 tracking-[0.2em] uppercase">POS_Y: {cursorY.get().toFixed(0)}</span>
            </div>
        </motion.div>
    );
}
