import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ACCEPTED_VIDEO_TYPES = ["video/mp4", "video/avi", "video/quicktime", "video/x-msvideo"];
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB

interface UploadSectionProps {
    onFileSelected?: (file: File, type: "image" | "video") => void;
}

export default function UploadSection({ onFileSelected }: UploadSectionProps) {
    const [dragActive, setDragActive] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const [fileType, setFileType] = useState<"image" | "video" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const validateFile = useCallback((file: File): { valid: boolean; type: "image" | "video"; error?: string } => {
        if (ACCEPTED_IMAGE_TYPES.includes(file.type)) {
            if (file.size > MAX_IMAGE_SIZE) {
                return { valid: false, type: "image", error: `Image too large. Max ${MAX_IMAGE_SIZE / 1024 / 1024}MB.` };
            }
            return { valid: true, type: "image" };
        }
        if (ACCEPTED_VIDEO_TYPES.includes(file.type)) {
            if (file.size > MAX_VIDEO_SIZE) {
                return { valid: false, type: "video", error: `Video too large. Max ${MAX_VIDEO_SIZE / 1024 / 1024}MB.` };
            }
            return { valid: true, type: "video" };
        }
        return { valid: false, type: "image", error: "Unsupported format. Upload JPEG, PNG, WEBP, MP4, AVI, or MOV." };
    }, []);

    const handleFile = useCallback((file: File) => {
        setError(null);
        const result = validateFile(file);
        if (!result.valid) {
            setError(result.error || "Invalid file.");
            return;
        }
        setSelectedFile(file);
        setFileType(result.type);

        if (result.type === "image") {
            const reader = new FileReader();
            reader.onload = (e) => setPreview(e.target?.result as string);
            reader.readAsDataURL(file);
        } else {
            setPreview(null);
        }
    }, [validateFile]);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setDragActive(false);
        const file = e.dataTransfer.files[0];
        if (file) handleFile(file);
    }, [handleFile]);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setDragActive(true);
    }, []);

    const handleDragLeave = useCallback(() => setDragActive(false), []);

    const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) handleFile(file);
    }, [handleFile]);

    const handleScan = () => {
        if (selectedFile && fileType && onFileSelected) {
            onFileSelected(selectedFile, fileType);
        }
    };

    const handleReset = () => {
        setSelectedFile(null);
        setPreview(null);
        setFileType(null);
        setError(null);
        if (inputRef.current) inputRef.current.value = "";
    };

    const formatSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    return (
        <section id="upload" className="relative flex min-h-screen flex-col items-center justify-center px-4 py-32">
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.7 }}
                className="flex flex-col items-center gap-6 max-w-lg w-full"
            >
                {/* Section header */}
                <div className="flex items-center gap-3 mb-2">
                    <div className="h-px w-8 bg-crimson/40" />
                    <span className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground">
                        SUBMIT EVIDENCE
                    </span>
                    <div className="h-px w-8 bg-crimson/40" />
                </div>

                {/* Drop zone */}
                <motion.div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onClick={() => !selectedFile && inputRef.current?.click()}
                    animate={dragActive ? { scale: 1.02, borderColor: "hsl(0, 72%, 51%)" } : {}}
                    className={`relative w-full rounded-sm glass-panel p-8 flex flex-col items-center gap-5 cursor-pointer transition-all duration-300 group ${dragActive
                        ? "border-crimson shadow-[0_0_40px_hsla(0,100%,50%,0.2)]"
                        : selectedFile
                            ? "border-crimson/30"
                            : "hover:border-crimson/40"
                        }`}
                >
                    <input
                        ref={inputRef}
                        type="file"
                        accept={[...ACCEPTED_IMAGE_TYPES, ...ACCEPTED_VIDEO_TYPES].join(",")}
                        onChange={handleInputChange}
                        className="hidden"
                    />

                    {/* Corner accents */}
                    <div className="hud-corner hud-corner-tl" />
                    <div className="hud-corner hud-corner-tr" />
                    <div className="hud-corner hud-corner-bl" />
                    <div className="hud-corner hud-corner-br" />

                    <AnimatePresence mode="wait">
                        {!selectedFile ? (
                            <motion.div
                                key="empty"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex flex-col items-center gap-4 py-8"
                            >
                                {/* Upload icon */}
                                <div className="relative">
                                    <div className="absolute inset-0 bg-crimson/20 blur-xl rounded-full" />
                                    <motion.div
                                        animate={{ y: [0, -6, 0] }}
                                        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                                        className="relative h-14 w-14 flex items-center justify-center border border-crimson/30 rounded-sm bg-crimson/5"
                                    >
                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.5"
                                            className="h-8 w-8 text-crimson group-hoverScale-110 transition-transform"
                                        >
                                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" strokeLinecap="round" strokeLinejoin="round" />
                                            <polyline points="17,8 12,3 7,8" strokeLinecap="round" strokeLinejoin="round" />
                                            <line x1="12" y1="3" x2="12" y2="15" strokeLinecap="round" />
                                        </svg>
                                    </motion.div>
                                </div>

                                <div className="text-center">
                                    <p className="font-mono text-xs text-foreground tracking-[0.1em] mb-1">
                                        DROP EVIDENCE HERE
                                    </p>
                                    <p className="font-mono text-[9px] text-muted-foreground/40 tracking-widest uppercase">
                                        JPEG • PNG • WEBP • MP4 • AVI
                                    </p>
                                </div>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="selected"
                                initial={{ opacity: 0, scale: 0.98 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0 }}
                                className="flex flex-col items-center gap-6 w-full"
                            >
                                {/* Media container */}
                                <div className="relative w-full max-w-[320px] aspect-video sm:aspect-square rounded-sm overflow-hidden border border-crimson/30 bg-black/40 shadow-2xl">
                                    {preview && fileType === "image" ? (
                                        <img
                                            src={preview}
                                            alt="Preview"
                                            className="w-full h-full object-cover opacity-90 saturate-[0.8]"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <div className="relative">
                                                <div className="absolute inset-0 bg-crimson/10 blur-2xl animate-pulse" />
                                                <svg viewBox="0 0 24 24" className="h-16 w-16 text-crimson/40">
                                                    <polygon points="5,3 19,12 5,21" fill="currentColor" opacity="0.2" />
                                                    <polygon points="5,3 19,12 5,21" stroke="currentColor" strokeWidth="1" fill="none" />
                                                </svg>
                                            </div>
                                        </div>
                                    )}

                                    {/* HUD Overlays on Preview */}
                                    <div className="absolute inset-0 pointer-events-none p-4">
                                        <div className="flex justify-between items-start">
                                            <div className="flex flex-col gap-1">
                                                <div className="font-mono text-[7px] text-crimson animate-pulse">[SCANNING_FRAME_01]</div>
                                                <div className="font-mono text-[6px] text-crimson/60 tracking-tighter">SIG_STRENGTH: 98.4%</div>
                                            </div>
                                            <div className="font-mono text-[6px] text-crimson/60 text-right">
                                                00:12:44:02<br />STABLE_LINK
                                            </div>
                                        </div>

                                        {/* Target Rect */}
                                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 border border-crimson/20">
                                            <div className="hud-corner hud-corner-tl w-1 h-1" />
                                            <div className="hud-corner hud-corner-tr w-1 h-1" />
                                            <div className="hud-corner hud-corner-bl w-1 h-1" />
                                            <div className="hud-corner hud-corner-br w-1 h-1" />
                                        </div>
                                    </div>

                                    {/* High-intensity scan line */}
                                    <motion.div
                                        animate={{ y: ["-100%", "400%"] }}
                                        transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                                        className="absolute inset-x-0 h-10 scan-line pointer-events-none z-10"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-background/40 to-transparent" />
                                </div>

                                {/* File info (HUD style) */}
                                <div className="w-full space-y-1 px-2">
                                    <div className="flex items-center gap-3">
                                        <div className="h-[2px] w-2 bg-crimson" />
                                        <span className="font-mono text-[10px] tracking-[0.3em] font-bold text-foreground truncate uppercase">
                                            {selectedFile.name}
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 mt-2">
                                        <div className="bg-white/[0.03] border border-white/[0.05] p-2 rounded-sm">
                                            <div className="font-mono text-[7px] text-muted-foreground tracking-widest uppercase">META_SIZE</div>
                                            <div className="font-mono text-[10px] text-foreground font-bold">{formatSize(selectedFile.size)}</div>
                                        </div>
                                        <div className="bg-white/[0.03] border border-white/[0.05] p-2 rounded-sm">
                                            <div className="font-mono text-[7px] text-muted-foreground tracking-widest uppercase">FORENSIC_TYPE</div>
                                            <div className="font-mono text-[10px] text-crimson font-bold uppercase">{fileType}</div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </motion.div>

                {/* Error message */}
                <AnimatePresence>
                    {error && (
                        <motion.p
                            initial={{ opacity: 0, y: -5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="font-mono text-xs text-destructive text-center"
                        >
                            ⚠ {error}
                        </motion.p>
                    )}
                </AnimatePresence>

                {/* Action buttons */}
                {selectedFile && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-4"
                    >
                        <motion.button
                            whileHover={{ scale: 1.05, boxShadow: "0 0 30px hsla(0, 100%, 50%, 0.3)" }}
                            whileTap={{ scale: 0.97 }}
                            onClick={handleScan}
                            className="border border-crimson bg-crimson/10 px-8 py-3 font-mono text-sm font-semibold tracking-[0.2em] text-crimson transition-colors hover:bg-crimson hover:text-primary-foreground"
                        >
                            ANALYZE
                        </motion.button>
                        <button
                            onClick={handleReset}
                            className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground hover:text-foreground transition-colors px-4 py-3"
                        >
                            CLEAR
                        </button>
                    </motion.div>
                )}
            </motion.div>

            {/* Ambient glow */}
            <div className="pointer-events-none absolute bottom-0 left-1/2 h-48 w-80 -translate-x-1/2 rounded-full bg-crimson/3 blur-[100px]" />
        </section>
    );
}
