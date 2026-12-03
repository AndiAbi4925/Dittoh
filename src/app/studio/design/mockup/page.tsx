import type { Metadata } from "next";
import { MockupCarouselStudio } from "@/components/design/MockupCarouselStudio";

export const metadata: Metadata = {
  title: "Device Mockup & Seamless Carousel Studio",
  description:
    "Frame screenshots in crisp browser, laptop, phone, or Swiss mattes and slice wide images into Instagram ZIP or LinkedIn PDF carousels locally.",
};

export default function MockupCarouselPage() {
  return <MockupCarouselStudio />;
}
