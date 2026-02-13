import { motion, AnimatePresence } from "framer-motion";
import type { AnalysisResult, EvidenceItem } from "@/services/api";
import type { AnalysisStatus } from "@/hooks/useAnalysis";

interface AnalysisViewProps {
    status: AnalysisStatus;
    result: AnalysisResult | null;
    error: string | null;
    progress: string;
    onReset: () => void;
}

const VERDICT_COLORS: Record<string, string> = {
    FAKE: "hsl(0, 72%, 51%)",       // crimson
    SUSPICIOUS: "hsl(40, 96%, 56%)", // amber
    REAL: "hsl(142, 71%, 45%)",      // green
    ERROR: "hsl(0, 0%, 50%)",        // gray
};

const SEVERITY_COLORS: Record<string, string> = {
    high: "text-red-400 border-red-400/30 bg-red-400/5",
    medium: "text-amber-400 border-amber-400/30 bg-amber-400/5",
    low: "text-emerald-400 border-emerald-400/30 bg-emerald-400/5",
    info: "text-blue-400 border-blue-400/30 bg-blue-400/5",
};

function NeuralPulse({ color }: { color: string }) {
    return (
        <div className="absolute inset-0 flex items-center justify-center translate-y-8 opacity-20 pointer-events-none">
            <svg width="600" height="200" viewBox="0 0 600 200">
                <motion.path
                    d="M0 100 Q 150 50, 300 100 T 600 100"
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                    animate={{
                        d: [
                            "M0 100 Q 150 50, 300 100 T 600 100",
                            "M0 100 Q 150 150, 300 100 T 600 100",
                            "M0 100 Q 150 50, 300 100 T 600 100",
                        ],
                    }}
                    transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                />
                <motion.path
                    d="M0 100 Q 150 0, 300 100 T 600 100"
                    fill="none"
                    stroke={color}
                    strokeWidth="1"
                    opacity="0.5"
                    animate={{
                        d: [
                            "M0 100 Q 150 0, 300 100 T 600 100",
                            "M0 100 Q 150 200, 300 100 T 600 100",
                            "M0 100 Q 150 0, 300 100 T 600 100",
                        ],
                    }}
                    transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                />
            </svg>
        </div>
    );
}

function CircularGauge({ score, verdict, size = 120 }: { score: number; verdict: string; size?: number }) {
    const radius = (size - 12) / 2;
    const circumference = 2 * Math.PI * radius;

    // Determine display metrics based on verdict
    const isReal = verdict === 'REAL';
    const displayValue = isReal ? (1 - score) : score;
    const color = isReal ? VERDICT_COLORS.REAL : (score > 0.75 ? VERDICT_COLORS.FAKE : VERDICT_COLORS.SUSPICIOUS);
    const label = isReal ? "AUTHENTICITY" : "FAKE PROBABILITY";

    // Animation target
    const offset = circumference * (1 - displayValue);

    return (
        <div className="relative group" style={{ width: size, height: size }}>
            <div className="absolute inset-0 bg-current blur-2xl opacity-5 group-hover:opacity-10 transition-opacity" style={{ color }} />
            <svg width={size} height={size} className="-rotate-90">
                <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="hsl(0,0%,15%)" strokeWidth={4} />
                <motion.circle
                    cx={size / 2} cy={size / 2} r={radius} fill="none"
                    stroke={color} strokeWidth={6} strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: offset }}
                    transition={{ duration: 2, ease: "circOut" }}
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-2xl font-black tracking-tighter" style={{ color }}>
                    {(displayValue * 100).toFixed(0)}%
                </span>
                <span className="font-mono text-[8px] tracking-[0.2em] text-muted-foreground">{label}</span>
            </div>
        </div>
    );
}

function HudMetadata({ result }: { result: AnalysisResult }) {
    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full">
            {[
                { label: "ENGINE_VER", val: "v4.2.1-STABLE" },
                { label: "LATENCY", val: `${result.processing_time}s` },
                { label: "MODEL_PRIORITY", val: result.xception_used ? "HYBRID" : "SINGLE_VIT" },
                { label: "NEURAL_CONF", val: result.face_detected ? "OPTIMIZED" : "NORMAL" },
                { label: "DOMINANT_ZONE", val: result.dominant_region?.toUpperCase() || "N/A" },
            ].map((item, i) => (
                <div key={i} className="glass-panel p-3 border-crimson/10 relative group hover:border-crimson/30 transition-colors">
                    <div className="hud-corner hud-corner-tl w-1 h-1" />
                    <div className="font-mono text-[7px] text-muted-foreground tracking-[0.2em] mb-1">{item.label}</div>
                    <div className="font-mono text-[10px] text-foreground font-bold tracking-widest">{item.val}</div>
                </div>
            ))}
        </div>
    );
}

function EvidenceCard({ item, index }: { item: EvidenceItem; index: number }) {
    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1 + index * 0.15, duration: 0.4 }}
            className={`relative border p-4 bg-gradient-to-r from-transparent to-white/[0.02] ${SEVERITY_COLORS[item.severity]}`}
        >
            <div className="hud-corner hud-corner-tl" />
            <div className="hud-corner hud-corner-br" />
            <div className="flex items-center gap-2 mb-2">
                <div className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                <span className="font-mono text-[9px] tracking-[0.2em] font-bold uppercase">{item.tag}</span>
                <div className="h-px flex-1 bg-current opacity-10 mx-2" />
                <span className="font-mono text-[8px] tracking-[0.2em] uppercase opacity-40">{item.severity}</span>
            </div>
            <h4 className="font-mono text-xs font-black mb-1.5 tracking-tight uppercase">{item.title}</h4>
            <p className="font-mono text-[10px] opacity-60 leading-relaxed italic">{item.description}</p>
        </motion.div>
    );
}

export default function AnalysisView({ status, result, error, progress, onReset }: AnalysisViewProps) {
    if (status === "idle") return null;

    return (
        <section className="relative flex min-h-screen flex-col items-center justify-center px-4 py-32 overflow-hidden">
            <AnimatePresence>
                {result && <NeuralPulse color={VERDICT_COLORS[result.verdict]} />}
            </AnimatePresence>

            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="flex flex-col items-center gap-8 max-w-3xl w-full relative z-10"
            >
                {/* Header HUD */}
                <div className="flex items-center gap-4 w-full">
                    <div className="h-px flex-1 bg-gradient-to-r from-transparent to-crimson/40" />
                    <span className="font-mono text-[10px] tracking-[0.4em] text-muted-foreground font-black uppercase">
                        FORENSIC REPORT // NO. 2026-X
                    </span>
                    <div className="h-px flex-1 bg-gradient-to-l from-transparent to-crimson/40" />
                </div>

                <AnimatePresence mode="wait">
                    {/* Loading state with Scan HUD */}
                    {(status === "uploading" || status === "analyzing") && (
                        <motion.div
                            key="loading"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex flex-col items-center gap-8 py-12 w-full"
                        >
                            <div className="relative w-48 h-48 flex items-center justify-center">
                                {/* Outer rotating HUD ring */}
                                <motion.div
                                    className="absolute inset-0 border-2 border-dashed border-crimson/10 rounded-full"
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                                />
                                <motion.div
                                    className="absolute inset-4 border border-crimson/20 rounded-full"
                                    animate={{ rotate: -360 }}
                                    transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                                />

                                {/* Scanning reticle */}
                                <div className="relative w-32 h-32">
                                    <div className="hud-corner hud-corner-tl w-6 h-6 border-crimson" />
                                    <div className="hud-corner hud-corner-tr w-6 h-6 border-crimson" />
                                    <div className="hud-corner hud-corner-bl w-6 h-6 border-crimson" />
                                    <div className="hud-corner hud-corner-br w-6 h-6 border-crimson" />

                                    <motion.div
                                        className="absolute inset-x-0 h-px bg-crimson shadow-[0_0_15px_hsl(var(--crimson))]"
                                        animate={{ top: ["0%", "100%", "0%"] }}
                                        transition={{ duration: 2, repeat: Infinity }}
                                    />

                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: [0.2, 1, 0.2] }}
                                            transition={{ duration: 1, repeat: Infinity }}
                                            className="font-mono text-[10px] text-crimson font-bold tracking-[0.2em]"
                                        >
                                            SCANNING...
                                        </motion.div>
                                    </div>
                                </div>
                            </div>

                            <div className="text-center space-y-2">
                                <p className="font-mono text-sm text-foreground font-black tracking-[0.2em]">
                                    {status === "uploading" ? "UPLOADING_EVIDENCE" : "RUNNING_NEURAL_MODELS"}
                                </p>
                                <div className="flex items-center gap-2 justify-center">
                                    <div className="h-1 w-1 bg-crimson rounded-full animate-pulse" />
                                    <p className="font-mono text-[9px] text-muted-foreground tracking-[0.1em] opacity-60 italic">
                                        {progress}
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* Error state */}
                    {status === "error" && (
                        <motion.div
                            key="error"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex flex-col items-center gap-4 py-8"
                        >
                            <div className="glass-panel p-8 border-red-500/30 text-center max-w-md relative">
                                <div className="hud-corner hud-corner-tl border-red-500" />
                                <div className="hud-corner hud-corner-br border-red-500" />
                                <p className="font-mono text-xs text-red-500 font-black mb-3 tracking-widest uppercase italic">⚠ SYSTEM_CRITICAL_ERROR</p>
                                <p className="font-mono text-[11px] text-muted-foreground leading-relaxed">{error}</p>
                            </div>
                            <button
                                onClick={onReset}
                                className="mt-4 font-mono text-[10px] tracking-[0.4em] text-crimson hover:text-foreground transition-colors border border-crimson/20 px-6 py-2 hover:bg-crimson/5"
                            >
                                RE-INITIALIZE
                            </button>
                        </motion.div>
                    )}

                    {/* Results HUD */}
                    {status === "done" && result && (
                        <motion.div
                            key="results"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex flex-col items-center gap-10 w-full"
                        >
                            {/* Main Verdict Card */}
                            <motion.div
                                initial={{ scale: 0.98, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ delay: 0.2, duration: 0.6 }}
                                className={`glass-panel border-2 p-8 w-full text-center relative overflow-hidden group ${result.verdict === 'FAKE' ? 'glitch-text' : ''}`}
                                style={{ borderColor: `${VERDICT_COLORS[result.verdict]}50` }}
                            >
                                {/* Background scanline for result */}
                                <div className="absolute inset-0 scan-line opacity-[0.03] pointer-events-none" />

                                <div className="hud-corner hud-corner-tl border-foreground/20" />
                                <div className="hud-corner hud-corner-tr border-foreground/20" />
                                <div className="hud-corner hud-corner-bl border-foreground/20" />
                                <div className="hud-corner hud-corner-br border-foreground/20" />

                                <motion.p
                                    className="font-mono text-6xl font-black tracking-[0.4em] mb-4 italic"
                                    style={{ color: VERDICT_COLORS[result.verdict] }}
                                    initial={{ letterSpacing: "1em", opacity: 0 }}
                                    animate={{ letterSpacing: "0.4em", opacity: 1 }}
                                    transition={{ delay: 0.4, duration: 1, ease: "circOut" }}
                                >
                                    {result.verdict}
                                </motion.p>

                                <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
                                    <div className="font-mono text-[9px] tracking-[0.2em] text-muted-foreground uppercase flex items-center gap-2">
                                        <span className="w-1.5 h-1.5 bg-crimson/40 rounded-full" />
                                        SOURCE: {result.filename}
                                    </div>
                                    <div className="font-mono text-[9px] tracking-[0.2em] text-muted-foreground uppercase flex items-center gap-2">
                                        <span className="w-1.5 h-1.5 bg-crimson/40 rounded-full" />
                                        TYPE: {result.media_type}
                                    </div>
                                    <div className="font-mono text-[9px] tracking-[0.2em] text-muted-foreground uppercase flex items-center gap-2">
                                        <span className="w-1.5 h-1.5 bg-crimson/40 rounded-full" />
                                        PROC_TIME: {result.processing_time}s
                                    </div>
                                </div>
                            </motion.div>

                            {/* HUD Metadata Grid */}
                            <HudMetadata result={result} />

                            {/* EXPLAINABILITY LAYER: Heatmap & Region */}
                            {result.heatmap && (
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.5 }}
                                    className="relative w-full flex flex-col md:flex-row gap-8 items-center justify-center p-6 border border-crimson/20 bg-crimson/5 rounded-lg"
                                >
                                    <div className="absolute top-0 left-0 w-4 h-4 border-t border-l border-crimson" />
                                    <div className="absolute top-0 right-0 w-4 h-4 border-t border-r border-crimson" />
                                    <div className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-crimson" />
                                    <div className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-crimson" />

                                    {/* Heatmap Image */}
                                    <div className="relative group">
                                        <img
                                            src={`data:image/jpeg;base64,${result.heatmap}`}
                                            alt="Forensic Heatmap"
                                            className="w-48 h-48 object-cover rounded-md border-2 border-crimson/50 shadow-[0_0_20px_rgba(220,20,60,0.3)]"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-2">
                                            <span className="font-mono text-[9px] text-crimson font-bold tracking-widest">GRAD-CAM ACTIVATION MAP</span>
                                        </div>
                                    </div>

                                    {/* Region Info */}
                                    <div className="flex flex-col gap-4 max-w-sm">
                                        <div className="space-y-1">
                                            <h4 className="font-mono text-[10px] tracking-[0.3em] text-crimson uppercase font-black">PRIMARY_ANOMALY_ZONE</h4>
                                            <p className="font-mono text-xl text-white font-bold">{result.primary_region?.toUpperCase() || "UNKNOWN"}</p>
                                        </div>
                                        <div className="space-y-2">
                                            <p className="font-mono text-[10px] text-muted-foreground leading-relaxed">
                                                Neural attention mapping indicates high-frequency irregularities in this region.
                                                This pattern is consistent with {result.verdict === 'FAKE' ? 'synthetic manipulation' : 'organic characteristics'}.
                                            </p>
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {/* Confidence & Score Visualization */}
                            <div className="flex flex-col lg:flex-row items-stretch gap-8 w-full">
                                <motion.div
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.6 }}
                                    className="glass-panel p-10 flex flex-col items-center justify-center gap-4 relative"
                                >
                                    <div className="hud-corner hud-corner-tl" />
                                    <CircularGauge score={result.confidence} verdict={result.verdict} />
                                    <div className="text-center mt-2">
                                        <p className="font-mono text-[7px] text-muted-foreground tracking-[0.3em] font-bold uppercase mb-1">
                                            {result.verdict === 'REAL' ? 'VERIFICATION_TRUST' : 'AGGREGATED_RISK'}
                                        </p>
                                        <p className="font-mono text-[9px] text-foreground tracking-[0.1em] opacity-60">High-fidelity neural weights applied</p>
                                    </div>
                                </motion.div>

                                <motion.div
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.7, duration: 0.4 }}
                                    className="glass-panel p-8 flex-1 w-full space-y-6 relative"
                                >
                                    <div className="hud-corner hud-corner-tr" />

                                    {/* ViT Score HUD Item */}
                                    <div className="space-y-2">
                                        <div className="flex items-baseline justify-between">
                                            <div className="flex flex-col">
                                                <span className="font-mono text-[10px] tracking-[0.3em] font-black text-foreground uppercase">ViT_ENGINE</span>
                                                <span className="font-mono text-[7px] text-muted-foreground tracking-widest">VISION_TRANSFORMER_v1</span>
                                            </div>
                                            <span className="font-mono text-lg font-black text-foreground italic">
                                                {(result.vit_score * 100).toFixed(1)}%
                                            </span>
                                        </div>
                                        <div className="h-2 bg-white/[0.03] border border-white/[0.05] rounded-none p-[1px]">
                                            <motion.div
                                                className="h-full"
                                                style={{ backgroundColor: VERDICT_COLORS[result.vit_score > 0.5 ? 'FAKE' : 'REAL'] }}
                                                initial={{ width: "0%" }}
                                                animate={{ width: `${result.vit_score * 100}%` }}
                                                transition={{ delay: 0.8, duration: 1.2, ease: "circOut" }}
                                            />
                                        </div>
                                    </div>

                                    {/* Xception Score HUD Item */}
                                    <div className="space-y-2">
                                        <div className="flex items-baseline justify-between">
                                            <div className="flex flex-col">
                                                <span className="font-mono text-[10px] tracking-[0.3em] font-black text-foreground uppercase">
                                                    XCEPTION_CORE {result.xception_used ? "" : "// BYPASSED"}
                                                </span>
                                                <span className="font-mono text-[7px] text-muted-foreground tracking-widest">CNN_FACE_EXTRACTION</span>
                                            </div>
                                            <span className="font-mono text-lg font-black text-foreground italic">
                                                {result.xception_score != null ? `${(result.xception_score * 100).toFixed(1)}%` : "N/A"}
                                            </span>
                                        </div>
                                        <div className="h-2 bg-white/[0.03] border border-white/[0.05] rounded-none p-[1px]">
                                            <motion.div
                                                className="h-full"
                                                style={{
                                                    backgroundColor: VERDICT_COLORS[result.xception_score != null && result.xception_score > 0.5
                                                        ? 'FAKE' : 'REAL']
                                                }}
                                                initial={{ width: "0%" }}
                                                animate={{ width: `${(result.xception_score ?? 0) * 100}%` }}
                                                transition={{ delay: 1, duration: 1.2, ease: "circOut" }}
                                            />
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4 pt-4 border-t border-white/[0.05]">
                                        <div className="flex items-center gap-2">
                                            <div className={`w-1.5 h-1.5 rounded-full ${result.face_detected ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-muted/40'}`} />
                                            <span className="font-mono text-[8px] tracking-[0.2em] font-bold uppercase">FACE_LOC_LOCK</span>
                                        </div>
                                        {result.temporal_flag && (
                                            <span className="font-mono text-[9px] tracking-[0.1em] px-2 py-0.5 rounded-sm text-amber-400 bg-amber-400/10">
                                                TEMPORAL ANOMALY
                                            </span>
                                        )}
                                    </div>
                                </motion.div>
                            </div>

                            {/* Video per-frame scores */}
                            {result.media_type === "video" && result.per_frame_scores && (
                                <motion.div
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.7, duration: 0.4 }}
                                    className="w-full space-y-6"
                                >
                                    {/* Score Bar Chart */}
                                    <div className="glass-panel rounded-sm p-5 w-full">
                                        <p className="font-mono text-[9px] tracking-[0.2em] text-muted-foreground mb-3">
                                            PER-FRAME ANALYSIS ({result.frames_analyzed} frames)
                                        </p>
                                        <div className="flex items-end gap-1 h-16">
                                            {result.per_frame_scores.map((frame, i) => {
                                                const score = frame.xception_score != null
                                                    ? frame.xception_score
                                                    : frame.vit_score;
                                                const color = score > 0.75 ? VERDICT_COLORS.FAKE : score > 0.55 ? VERDICT_COLORS.SUSPICIOUS : VERDICT_COLORS.REAL;
                                                return (
                                                    <motion.div
                                                        key={i}
                                                        className="flex-1 rounded-t-sm"
                                                        style={{ backgroundColor: color }}
                                                        initial={{ height: 0 }}
                                                        animate={{ height: `${score * 100}%` }}
                                                        transition={{ delay: 0.8 + i * 0.05, duration: 0.3 }}
                                                        title={`Frame ${i + 1}: ${(score * 100).toFixed(1)}%`}
                                                    />
                                                );
                                            })}
                                        </div>
                                        <div className="flex justify-between mt-1">
                                            <span className="font-mono text-[8px] text-muted-foreground/40">FRAME 1</span>
                                            <span className="font-mono text-[8px] text-muted-foreground/40">
                                                FRAME {result.frames_analyzed}
                                            </span>
                                        </div>
                                    </div>

                                    {/* HEATMAP GALLERY */}
                                    <div className="glass-panel rounded-sm p-5 w-full overflow-hidden">
                                        <p className="font-mono text-[9px] tracking-[0.2em] text-muted-foreground mb-3 uppercase">
                                            Frame-by-Frame Heatmap Extraction
                                        </p>
                                        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                                            {result.per_frame_scores
                                                .filter(f => f.heatmap)
                                                .map((frame, i) => (
                                                    <motion.div
                                                        key={frame.frame_index}
                                                        initial={{ opacity: 0, scale: 0.9 }}
                                                        animate={{ opacity: 1, scale: 1 }}
                                                        transition={{ delay: 1 + i * 0.1 }}
                                                        className="flex-shrink-0 relative group"
                                                    >
                                                        <div className="hud-corner hud-corner-tl" />
                                                        <div className="hud-corner hud-corner-br" />

                                                        <img
                                                            src={`data:image/jpeg;base64,${frame.heatmap}`}
                                                            alt={`Frame ${frame.frame_index}`}
                                                            className="w-32 h-32 object-cover border border-crimson/20 rounded-sm"
                                                        />

                                                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
                                                            <span className="font-mono text-[8px] text-crimson font-bold">FRAME {frame.frame_index}</span>
                                                            <span className="font-mono text-[8px] text-white">
                                                                P: {frame.primary_region || "N/A"}
                                                            </span>
                                                        </div>
                                                    </motion.div>
                                                ))}
                                            {result.per_frame_scores.filter(f => f.heatmap).length === 0 && (
                                                <div className="w-full text-center py-4 font-mono text-[10px] text-muted-foreground italic">
                                                    No face heatmaps generated for this video.
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {result.temporal_std != null && (
                                        <p className="font-mono text-[9px] text-muted-foreground/60 mt-2 text-center">
                                            Temporal σ = {result.temporal_std.toFixed(4)}
                                            {result.face_frame_ratio != null && ` • Face ratio: ${(result.face_frame_ratio * 100).toFixed(0)}%`}
                                        </p>
                                    )}
                                </motion.div>
                            )}

                            {/* Evidence panels */}
                            <div className="w-full space-y-3">
                                <p className="font-mono text-[9px] tracking-[0.2em] text-muted-foreground">
                                    EVIDENCE ({result.evidence.length} items)
                                </p>
                                {result.evidence.map((item, i) => (
                                    <EvidenceCard key={item.tag} item={item} index={i} />
                                ))}
                            </div>

                            {/* Actions */}
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 1.2, duration: 0.3 }}
                                className="flex items-center gap-4"
                            >
                                <motion.button
                                    whileHover={{ scale: 1.05, boxShadow: "0 0 30px hsla(0, 100%, 50%, 0.3)" }}
                                    whileTap={{ scale: 0.97 }}
                                    onClick={onReset}
                                    className="border border-crimson bg-crimson/10 px-8 py-3 font-mono text-sm font-semibold tracking-[0.2em] text-crimson transition-colors hover:bg-crimson hover:text-primary-foreground"
                                >
                                    ANALYZE ANOTHER
                                </motion.button>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>

            {/* Ambient glow */}
            <div className="pointer-events-none absolute bottom-0 left-1/2 h-48 w-80 -translate-x-1/2 rounded-full bg-crimson/3 blur-[100px]" />
        </section>
    );
}
