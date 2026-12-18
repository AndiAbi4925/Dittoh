import type { Metadata } from "next";
import { Suspense } from "react";
import { LatexFormulaStudio } from "@/components/docs/LatexFormulaStudio";

export const metadata: Metadata = {
  title: "LaTeX Formula Converter & Studio",
  description:
    "Convert raw LaTeX or plain math into crisp Vector SVGs, 4K slide PNGs, readable Unicode text, spoken English, Microsoft Word MathML, and runnable code locally in your browser.",
};

export default function LatexFormulaPage() {
  return (
    <Suspense fallback={null}>
      <LatexFormulaStudio />
    </Suspense>
  );
}
