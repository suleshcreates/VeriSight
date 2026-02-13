import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import UploadSection from "@/components/UploadSection";
import AnalysisView from "@/components/AnalysisView";
import FileCardSection from "@/components/FileCardSection";
import ScanSection from "@/components/ScanSection";
import ConfidenceSection from "@/components/ConfidenceSection";
import VerdictSection from "@/components/VerdictSection";
import EvidencePanels from "@/components/EvidencePanels";
import FinalSection from "@/components/FinalSection";
import Footer from "@/components/Footer";
import ForensicBackground from "@/components/ForensicBackground";
import Reticle from "@/components/Reticle";
import { useAnalysis } from "@/hooks/useAnalysis";

const Index = () => {
  const { status, result, error, progress, analyze, reset } = useAnalysis();

  const handleFileSelected = (file: File, type: "image" | "video") => {
    analyze(file, type);
  };

  const handleReset = () => {
    reset();
    // Scroll back to upload section
    const el = document.getElementById("upload");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <main className="bg-background relative cursor-none select-none">
      <ForensicBackground />
      <Reticle />
      <Navbar />
      <HeroSection />
      <UploadSection onFileSelected={handleFileSelected} />

      {/* Show analysis results when active, otherwise show demo sections */}
      {status !== "idle" ? (
        <AnalysisView
          status={status}
          result={result}
          error={error}
          progress={progress}
          onReset={handleReset}
        />
      ) : (
        <>
          <FileCardSection />
          <ScanSection />
          <ConfidenceSection />
          <VerdictSection />
          <EvidencePanels />
        </>
      )}

      <FinalSection />
      <Footer />
    </main>
  );
};

export default Index;
