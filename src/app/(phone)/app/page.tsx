import type { Metadata } from "next";
import { ClientApp } from "@/components/ClientApp";

export const metadata: Metadata = { title: "My health card · Voice Health Card" };

export default function AppPage() {
  return <ClientApp />;
}
