import type { Metadata } from "next";
import { PatientFlow } from "@/components/PatientFlow";

export const metadata: Metadata = { title: "Patient", robots: { index: false } };

export default function PatientPage() {
  return <PatientFlow />;
}
