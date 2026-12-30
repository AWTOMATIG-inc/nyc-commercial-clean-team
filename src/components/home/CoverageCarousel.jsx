"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import "swiper/css/effect-coverflow";
import "swiper/css/pagination";
import { Autoplay, EffectCoverflow } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "../../app/swiper-custom.css";

const DEPTH = 500;
const PERSPECTIVE = 1200; // set by Swiper's own CSS
const RADIUS = 16;

// Runs after coverflow has set its transform.
const shapeSlides = (swiper) => {
  const { slides, slidesGrid, slidesSizesGrid, params } = swiper;
  const slideWidth = slidesSizesGrid[0];
  const step = slidesGrid[1] - slidesGrid[0];
  if (!slideWidth || !step) return;
  // Phones have narrower slides, so the centre photo is widened a bit more.
  const extraWidth = params.slidesPerView === 2 ? 0.78 : 0.6;

  slides.forEach((slide) => {
    const distance = Math.abs(slide.progress);
    // The extra width follows the swipe position, so it changes gradually.
    const widen = 1 + extraWidth * Math.max(0, 1 - distance);
    slide.style.transform += ` scaleX(${widen})`;
    // Undo the widening and the depth shrink for the corners, so every photo
    // shows the same round corner on screen.
    const shrink =
      PERSPECTIVE / (PERSPECTIVE + (DEPTH * distance * step) / slideWidth);
    const radius = RADIUS / shrink;
    slide.style.borderRadius = `${radius / widen}px / ${radius}px`;
  });
};

// Jumps several slides at once. Swiper's own slideToLoop leaves one side of the
// row short of photos, so refill it first, as slideNext and slidePrev do.
const moveBy = (swiper, steps) => {
  if (!steps) return;
  const directions = steps > 0 ? ["prev", "next"] : ["next", "prev"];
  directions.forEach((direction) => swiper.loopFix({ direction }));
  void swiper.wrapperEl.clientLeft; // apply the refill before animating
  swiper.slideTo(swiper.activeIndex + steps);
};

export default function CoverageCarousel({ images, imageClassName }) {
  const swiperRef = useRef(null);
  const [current, setCurrent] = useState(0);
  const count = images.length;

  // Dots: take the shorter way round.
  const goTo = (index) => {
    const swiper = swiperRef.current;
    if (!swiper) return;
    const forward = (index - (swiper.realIndex % count) + count) % count;
    moveBy(swiper, forward > count / 2 ? forward - count : forward);
  };

  return (
    <>
      <Swiper
        effect={"coverflow"}
        grabCursor={true}
        centeredSlides={true}
        slidesPerView={3}
        // These gaps make the outer photos end exactly at the carousel's edge.
        // Other values cut off their rounded corners.
        breakpoints={{
          320: {
            slidesPerView: 2,
            spaceBetween: "17%",
          },

          768: {
            slidesPerView: 3,
            spaceBetween: "3.15%",
          },
        }}
        loop={true}
        // Keeps enough slides ready on both sides, so the row stays symmetrical.
        loopAdditionalSlides={2}
        autoplay={{
          delay: 3000,
          disableOnInteraction: false,
        }}
        coverflowEffect={{
          rotate: 0,
          stretch: 0,
          depth: DEPTH,
          modifier: 1,
          slideShadows: true,
        }}
        modules={[EffectCoverflow, Autoplay]}
        onSwiper={(swiper) => {
          swiperRef.current = swiper;
        }}
        onSetTranslate={shapeSlides}
        onClick={(swiper) => {
          if (swiper.animating || swiper.clickedIndex === undefined) return;
          moveBy(swiper, swiper.clickedIndex - swiper.activeIndex);
        }}
        onRealIndexChange={(swiper) => setCurrent(swiper.realIndex % count)}
        className="custom-swiper"
      >
        {/* Two full sets: the loop needs more than 5 slides, and a partial
            second set would repeat some boroughs more often than others. */}
        {[...images, ...images].map((item, id) => (
          <SwiperSlide key={id}>
            <Image
              width={500}
              height={400}
              className={imageClassName}
              src={item}
              alt="slider"
            />
          </SwiperSlide>
        ))}
      </Swiper>
      {/* Own dots: Swiper would draw one per slide, 10 instead of 5. */}
      <div className="swiper-pagination-bullets swiper-pagination-horizontal flex justify-center mt-6">
        {images.map((_, id) => (
          <button
            key={id}
            type="button"
            aria-label={`Show slide ${id + 1} of ${count}`}
            aria-current={id === current ? "true" : undefined}
            onClick={() => goTo(id)}
            className={`swiper-pagination-bullet cursor-pointer ${
              id === current ? "swiper-pagination-bullet-active" : ""
            }`}
          />
        ))}
      </div>
    </>
  );
}
