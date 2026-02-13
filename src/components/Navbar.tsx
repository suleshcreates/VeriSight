import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

const navItems = [
    { label: "HOME", href: "#hero" },
    { label: "SCAN", href: "#upload" },
    { label: "HOW IT WORKS", href: "#scan" },
    { label: "EVIDENCE", href: "#evidence" },
];

export default function Navbar() {
    const [scrolled, setScrolled] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 40);
        window.addEventListener("scroll", onScroll);
        return () => window.removeEventListener("scroll", onScroll);
    }, []);

    const scrollTo = (href: string) => {
        setMobileOpen(false);
        const id = href.replace("#", "");
        const el = document.getElementById(id);
        if (el) {
            el.scrollIntoView({ behavior: "smooth" });
        }
    };

    return (
        <motion.nav
            initial={{ y: -80 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled
                ? "bg-background/80 backdrop-blur-xl border-b border-border/40"
                : "bg-transparent"
                }`}
        >
            <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
                {/* Logo */}
                <button
                    onClick={() => scrollTo("#hero")}
                    className="flex items-center gap-3 group"
                >
                    <div className="relative h-8 w-8 flex items-center justify-center">
                        <div className="absolute inset-0 rounded-sm border border-crimson/40 group-hover:border-crimson/80 transition-colors" />
                        <div className="h-2 w-2 rounded-full bg-crimson pulse-red" />
                    </div>
                    <span className="font-display text-sm font-bold tracking-[0.3em] text-foreground">
                        VERISIGHT
                    </span>
                </button>

                {/* Desktop nav */}
                <div className="hidden md:flex items-center gap-8">
                    {navItems.map((item) => (
                        <button
                            key={item.label}
                            onClick={() => scrollTo(item.href)}
                            className="font-mono text-[11px] tracking-[0.2em] text-muted-foreground hover:text-crimson transition-colors duration-300 relative group"
                        >
                            {item.label}
                            <span className="absolute -bottom-1 left-0 w-0 h-px bg-crimson group-hover:w-full transition-all duration-300" />
                        </button>
                    ))}
                    <div className="h-4 w-px bg-crimson/20" />
                    <div className="flex items-center gap-2.5 px-3 py-1 bg-emerald-500/5 border border-emerald-500/20 rounded-full">
                        <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981] animate-pulse" />
                        <span className="font-mono text-[9px] font-bold tracking-[0.2em] text-emerald-400">
                            SYSTEM_ONLINE
                        </span>
                    </div>
                </div>

                {/* Mobile hamburger */}
                <button
                    onClick={() => setMobileOpen(!mobileOpen)}
                    className="md:hidden flex flex-col gap-1.5 p-2"
                    aria-label="Toggle menu"
                >
                    <motion.span
                        animate={mobileOpen ? { rotate: 45, y: 6 } : { rotate: 0, y: 0 }}
                        className="block h-px w-5 bg-foreground origin-center"
                    />
                    <motion.span
                        animate={mobileOpen ? { opacity: 0 } : { opacity: 1 }}
                        className="block h-px w-5 bg-foreground"
                    />
                    <motion.span
                        animate={
                            mobileOpen ? { rotate: -45, y: -6 } : { rotate: 0, y: 0 }
                        }
                        className="block h-px w-5 bg-foreground origin-center"
                    />
                </button>
            </div>

            {/* Mobile menu */}
            <AnimatePresence>
                {mobileOpen && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="md:hidden bg-background/95 backdrop-blur-xl border-b border-border/40 overflow-hidden"
                    >
                        <div className="px-6 py-4 flex flex-col gap-4">
                            {navItems.map((item, i) => (
                                <motion.button
                                    key={item.label}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    onClick={() => scrollTo(item.href)}
                                    className="font-mono text-xs tracking-[0.2em] text-muted-foreground hover:text-crimson transition-colors text-left py-2 border-b border-border/20"
                                >
                                    {item.label}
                                </motion.button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.nav>
    );
}
