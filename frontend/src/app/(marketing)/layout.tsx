import { MarketingNav } from "@/components/marketing/marketing-nav";
import { Footer } from "@/components/marketing/footer";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-paper">
      <MarketingNav />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
