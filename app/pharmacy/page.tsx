import type { Metadata } from "next";
import { PharmacyScreen } from "@/components/PharmacyScreen";
export const metadata: Metadata = { title: "Pharmacy", robots: { index: false } };
export default function PharmacyPage() { return <PharmacyScreen />; }
