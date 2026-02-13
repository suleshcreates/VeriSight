import { useState, useCallback } from "react";
import { analyzeImage, analyzeVideo, type AnalysisResult } from "@/services/api";

export type AnalysisStatus = "idle" | "uploading" | "analyzing" | "done" | "error";

interface UseAnalysisReturn {
    status: AnalysisStatus;
    result: AnalysisResult | null;
    error: string | null;
    progress: string;
    analyze: (file: File, type: "image" | "video") => Promise<void>;
    reset: () => void;
}

export function useAnalysis(): UseAnalysisReturn {
    const [status, setStatus] = useState<AnalysisStatus>("idle");
    const [result, setResult] = useState<AnalysisResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [progress, setProgress] = useState("");

    const analyze = useCallback(async (file: File, type: "image" | "video") => {
        setStatus("uploading");
        setResult(null);
        setError(null);
        setProgress("Uploading file...");

        try {
            setStatus("analyzing");
            setProgress(
                type === "video"
                    ? "Extracting frames & running dual-model analysis..."
                    : "Running ViT + Xception analysis..."
            );

            const analysisResult =
                type === "image" ? await analyzeImage(file) : await analyzeVideo(file);

            setResult(analysisResult);
            setStatus("done");
            setProgress("");
        } catch (err) {
            const message =
                err instanceof Error ? err.message : "Analysis failed. Check backend.";
            setError(message);
            setStatus("error");
            setProgress("");
        }
    }, []);

    const reset = useCallback(() => {
        setStatus("idle");
        setResult(null);
        setError(null);
        setProgress("");
    }, []);

    return { status, result, error, progress, analyze, reset };
}
