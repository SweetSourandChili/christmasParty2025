import { redirect } from "next/navigation";

export default function LegacyTasksRedirect() {
  redirect("/playground?tab=logistics");
}
