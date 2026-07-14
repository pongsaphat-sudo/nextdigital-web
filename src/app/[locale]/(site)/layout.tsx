import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { FloatingCTA } from "@/components/FloatingCTA";
import { MobileStickyBar } from "@/components/MobileStickyBar";

// Shared chrome for every content page (About, Services, Portfolio, Articles,
// Contact, legal). The home page ("/") lives outside this route group and
// ships its own self-contained nav — see [locale]/page.tsx.
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <FloatingCTA />
      <MobileStickyBar />
    </div>
  );
}
