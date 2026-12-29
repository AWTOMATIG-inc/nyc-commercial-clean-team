"use client";
import { surfaces } from "@/constant/services/surfaces";
import { Autoplay, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import CommonHeading from "../CommonHeading";
import ServicesBlogCard from "../ServicesBlogCard";

export default function SurfacesSection() {
  return (
    <section className="container mt-8 sm:mt-16">
      <CommonHeading
        center={true}
        title="Surfaces"
        heading="Floors and finishes maintained"
        subHeading="Professional floor care that protects your surfaces and extends their lifespan."
      />
      <div className="mt-8 sm:mt-16">
        <Swiper
          slidesPerView={1}
          loop={true}
          speed={700}
          modules={[Autoplay, Pagination]}
          autoplay={{
            delay: 3000,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
          }}
          onInit={(swiper) => {
            // No automatic movement for visitors who asked their device for less motion.
            if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
              swiper.autoplay.stop();
            }
          }}
          pagination={{
            el: ".custom-pagination-surfaces",
            clickable: true,
          }}
          breakpoints={{
            640: {
              slidesPerView: 2,
              spaceBetween: 25,
            },
            1024: {
              slidesPerView: 2,
              spaceBetween: 60,
            },
            1280: {
              slidesPerView: 3,
              spaceBetween: 50,
            },
          }}
        >
          {/* h-auto + grid: every card is as tall as the tallest one */}
          {surfaces.map((item) => (
            <SwiperSlide key={item.id} className="h-auto! grid!">
              <ServicesBlogCard blog={item} href={item.newUrl} />
            </SwiperSlide>
          ))}
        </Swiper>
        {/* Pagination OUTSIDE slider */}
        <div className="custom-pagination-surfaces flex justify-center mt-6"></div>
      </div>
    </section>
  );
}
