import type { Metadata } from "next";
import { ClientOnboarding } from "@/components/ClientOnboarding";

export const metadata: Metadata = { title: "Set up · Voice Health Card" };

export default function StartPage() {
  return <ClientOnboarding />;
}
