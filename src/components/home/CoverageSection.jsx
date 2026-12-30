import { coverage, coverageMobile } from "@/constant/home/coverage";
import CommonHeading from "../CommonHeading";
import CoverageCarousel from "./CoverageCarousel";
export default function CoverageSection() {
  return (
    <section className="container mt-8 sm:mt-16">
      <div>
        <CommonHeading
          title="Coverage"
          heading="Serving All Five Boroughs"
          subHeading="We provide commercial cleaning services across Manhattan, Brooklyn, Queens, The Bronx,
Staten Island, and Long Island."
        />
      </div>
      <div className="mt-8 sm:mt-16 hidden sm:block">
        <CoverageCarousel
          images={coverage}
          imageClassName="h-100 object-fill"
        />
      </div>
      <div className="mt-8 sm:mt-16  sm:hidden">
        <CoverageCarousel
          images={coverageMobile}
          imageClassName="h-100 object-fit"
        />
      </div>
    </section>
  );
}
