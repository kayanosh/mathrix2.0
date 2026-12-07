"use client";

import { use } from "react";
import PupilHomework from "@/components/homework/PupilHomework";

/** A primary pupil doing one piece of homework. */
export default function PupilHomeworkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <PupilHomework id={id} home="/ks2" />;
}
