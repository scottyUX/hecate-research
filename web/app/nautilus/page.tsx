import { NautilusGuide } from "@/components/nautilus/guide";
import { requireJournalPage } from "@/lib/auth";

export const metadata = {
  title: "Nautilus guide · Hecate Lab",
  robots: { index: false, follow: false },
};

export default async function NautilusGuidePage() {
  await requireJournalPage("/nautilus");
  return <NautilusGuide />;
}
