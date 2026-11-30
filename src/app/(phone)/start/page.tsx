import type { Metadata } from "next";
import { ClientOnboarding } from "@/components/ClientOnboarding";

export const metadata: Metadata = { title: "Set up · Parchi" };

export default function StartPage() {
  return <ClientOnboarding />;
}
