import { redirect } from "next/navigation";

/** Temporary: the landing page lands in the next milestone. */
export default function Home() {
  redirect("/dashboard");
}
