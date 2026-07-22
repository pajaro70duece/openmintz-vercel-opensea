import MintDashboard from "@/components/MintDashboard";
import WorldBackground from "@/components/WorldBackground";

export default function Home() {
  return (
    <main className="app-shell">
      <WorldBackground />
      <div className="ambient-vignette" />
      <MintDashboard />
    </main>
  );
}
