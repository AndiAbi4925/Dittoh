import type { Metadata } from "next";
import { Suspense } from "react";
import { HalftonePrintStudio } from "@/components/image/HalftonePrintStudio";

export const metadata: Metadata = {
  title: "Halftone, Dither & Risograph Print FX",
  description:
    "Apply Dot Halftone, 2-Ink Risograph misregistration, Bayer ordered dithers, and 1-bit Atkinson dithering locally in your browser.",
};

export default function HalftonePrintPage() {
  return (
    <Suspense fallback={null}>
      <HalftonePrintStudio />
    </Suspense>
  );
}
