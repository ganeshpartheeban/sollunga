import type { Metadata } from "next";
import { ReceptionScreen } from "@/components/ReceptionScreen";
export const metadata: Metadata = { title: "Reception", robots: { index: false } };
export default function ReceptionPage() { return <ReceptionScreen />; }
