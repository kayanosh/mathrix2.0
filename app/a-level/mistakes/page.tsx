import ALevelHeader from "@/components/alevel/ALevelHeader";
import Mistakes from "@/components/alevel/Mistakes";

export const metadata = { title: "Redo my mistakes · A-level Maths · Mathrix" };

/** The A-level questions a student got wrong and hasn't got right since, to try again. */
export default function ALevelMistakesPage() {
  return (
    <div className="min-h-screen bg-gray-50/60 text-gray-900">
      <ALevelHeader back={{ href: "/a-level", label: "A-level Maths" }} />
      <Mistakes />
    </div>
  );
}
