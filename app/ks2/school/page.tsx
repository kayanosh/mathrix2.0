import { redirect } from "next/navigation";

/** The old KS2 school picker. A school's own account decides this now. */
export default function KS2SchoolPage() {
  redirect("/school");
}
