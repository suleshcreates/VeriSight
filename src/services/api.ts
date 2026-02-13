/**
 * VERISIGHT API client — communicates with the Python FastAPI backend.
 * 
 * In dev mode, requests proxy through Vite to http://localhost:8000.
 */

export interface EvidenceItem {
    tag: string;
    title: string;
    description: string;
    severity: "high" | "medium" | "low" | "info";
}

export interface FrameScore {
    frame_index: number;
    vit_score: number;
    xception_score: number | null;
    face_detected: boolean;
    heatmap?: string;
    primary_region?: string;
}

export interface AnalysisResult {
    verdict: "FAKE" | "SUSPICIOUS" | "REAL" | "ERROR";
    confidence: number;
    vit_score: number;
    xception_score: number | null;
    xception_used: boolean;
    face_detected: boolean;
    evidence: EvidenceItem[];
    media_type: "image" | "video";
    processing_time: number;
    filename: string;
    // Video-specific
    face_frame_ratio?: number;
    temporal_flag?: boolean;
    temporal_std?: number;
    per_frame_scores?: FrameScore[];
    frames_analyzed?: number;
    dominant_region?: string;
    // Explainability
    heatmap?: string; // base64
    primary_region?: string;
    // Error
    error?: string;
}

export interface HealthResponse {
    status: string;
    models_loaded: {
        vit: boolean;
        xception: boolean;
        face_detector: boolean;
    };
    version: string;
}

const API_BASE = "";  // Proxied through Vite in dev

/**
 * Check backend health and model load status.
 */
export async function checkHealth(): Promise<HealthResponse> {
    const res = await fetch(`${API_BASE}/health`);
    if (!res.ok) throw new Error(`Health check failed: ${res.status}`);
    return res.json();
}

/**
 * Analyze an image file for deepfake indicators.
 */
export async function analyzeImage(file: File): Promise<AnalysisResult> {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`${API_BASE}/analyze/image`, {
        method: "POST",
        body: formData,
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: "Unknown error" }));
        throw new Error(err.detail || `Analysis failed: ${res.status}`);
    }

    return res.json();
}

/**
 * Analyze a video file for deepfake indicators.
 */
export async function analyzeVideo(file: File): Promise<AnalysisResult> {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`${API_BASE}/analyze/video`, {
        method: "POST",
        body: formData,
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: "Unknown error" }));
        throw new Error(err.detail || `Analysis failed: ${res.status}`);
    }

    return res.json();
}
