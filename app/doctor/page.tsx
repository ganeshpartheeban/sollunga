import type { Metadata } from "next";
import { DoctorScreen } from "@/components/DoctorScreen";
export const metadata: Metadata = { title: "Doctor", robots: { index: false } };
export default function DoctorPage() { return <DoctorScreen />; }
