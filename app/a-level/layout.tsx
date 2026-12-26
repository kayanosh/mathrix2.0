import ExamSaver from "@/components/alevel/ExamSaver";

export default function ALevelLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ExamSaver />
      {children}
    </>
  );
}
