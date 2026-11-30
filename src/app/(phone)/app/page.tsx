import type { Metadata } from "next";
import { ClientApp } from "@/components/ClientApp";

export const metadata: Metadata = { title: "My health card · Parchi" };

export default function AppPage() {
  return <ClientApp />;
}
