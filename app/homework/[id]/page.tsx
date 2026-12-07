"use client";

import { use } from "react";
import PupilHomework from "@/components/homework/PupilHomework";

/** A pupil doing one piece of homework, from their homework list or a notification. */
export default function HomeworkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <PupilHomework id={id} home="/homework" />;
}
