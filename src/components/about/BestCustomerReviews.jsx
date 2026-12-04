"use client";
import glassClean from "@/assets/home/services/glass-clean.webp";
import { formatReviewDate } from "@/utility/formatReviewDate";
import { Icon } from "@iconify/react";
import Image from "next/image";
import { useRef, useState } from "react";
import { Autoplay, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import CommonHeading from "../CommonHeading";
import Counter from "../Counter";
const steps = [
  {
    id: 1,
    score: 500,
    sign:"+",
    title: "Facilities\nServiced",
    image: glassClean,
  },
  {
    id: 2,
    score: 5,
    sign:"",
    title: "NYC\nBoroughs Covered",
    image: glassClean,
  },
  {
    id: 3,
    score: 98,
    sign:"%",
    title: "Client\nRetention Rate",
    image: glassClean,
  },
  {
    id: 4,
    score: 200,
    sign:"+",
    title: "Happy\nCustomers",
    image: glassClean,
  },
];
export default function BestCustomerReviews({ feedbacks = [] }) {
  const reviews = feedbacks;
  const [active, setActive] = useState(0);
  const swiperRef = useRef(null);
  return (
    <section className="container my-8 sm:my-16 py-8 sm:py-16 sm:px-14 md:px-20 bg-[linear-gradient(149.48deg,#212222_-21.76%,#92DFF3_29.38%,#7AD7F0_100.94%)]  rounded-xl">
      <CommonHeading
        center={true}
        title="Client Reviews"
        heading="What Our Customers Say"
        subHeading="Real Google reviews from the businesses we clean for."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 border rounded-xl p-5 gap-8 sm:gap-10 my-8 sm:my-16">
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          {reviews.map((review, i) => (
            <div
              onClick={() => swiperRef.current?.slideToLoop(i)}
              key={review._id}
              className="rounded-xl relative bg-white h-40 sm:h-71.25 cursor-pointer flex flex-col items-center justify-center gap-3 p-2"
            >
              <Image
                src={`/api/uploads/feedback/${review.image}`}
                alt={review.clientName}
                width={96}
                height={96}
                className="size-14 sm:size-24 rounded-full object-cover"
              />
              <p className="text-xs sm:text-sm font-bold text-center line-clamp-2">
                {review.clientName}
              </p>
              {active === i && <div className="absolute top-0 left-0 w-full h-full bg-red-500/20  rounded-xl"><span className="flex flex-col justify-end items-center h-full pb-4 text-red-500"><Icon icon="gg:quote" width="48" height="48" /></span></div>}
            </div>
          ))}
        </div>
        <div>
          <Swiper
            spaceBetween={0}
            slidesPerView={1}
            loop={true}
            modules={[Autoplay, Pagination]}
            autoplay={{
              delay: 2500,
              disableOnInteraction: false,
            }}
            onSwiper={(swiper) => (swiperRef.current = swiper)}
            onSlideChange={(swiper) => setActive(swiper.realIndex)}
          >
            {reviews.map((review) => (
              <SwiperSlide key={review._id}>
                <div>
                  <div>
                    <div className="flex text-red relative -left-1">
                      {Array.from({ length: review.rating }).map((_, index) => (
                        <Icon
                          key={index}
                          icon="material-symbols-light:star"
                          width="24"
                          height="24"
                        />
                      ))}
                    </div>
                    <span>Rated {review.rating}.0</span>
                  </div>
                  <p className="my-4">{review.feedback}</p>
                  <hr className="my-3" />
                  <div>
                    <h4>{review.clientName}</h4>
                    <p>{formatReviewDate(review.feedbackDate)}</p>
                  </div>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
         
        </div>
      </div>
      <div className="border grid grid-cols-2 md:grid-cols-4">
        {steps.map((item, id) => (
          <div
            key={item.id}
            className={` flex-col items-center justify-center text-center p-10 ${steps.length - 1 === id ? "" : " border-r border-b md:border-b-0"}`}
          >
          <Counter value={item.score} sign={item.sign} className="text-4xl sm:text-4xl lg:text-5xl xl:text-7xl whitespace-pre-wrap"/>
            <p>{item.title}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
