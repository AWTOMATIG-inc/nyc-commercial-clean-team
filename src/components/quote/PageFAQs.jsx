"use client";
// FAQ block on the CMS landing pages. Adapted from the homepage FAQs: same
// image-left / accordion-right layout and slate answer panel, with the section
// heading style the landing pages use. Answers stay in the HTML when closed.
import faqImage from "@/assets/home/faq.webp";
import { Icon } from "@iconify/react";
import Image from "next/image";
import { useId, useState } from "react";

export default function PageFAQs({ faqs, pageTitle }) {
  const [open, setOpen] = useState(0);
  const baseId = useId();
  if (!faqs?.length) return null;

  return (
    <section className="container my-10 md:my-14 lg:my-20">
      <div className="grid md:grid-cols-[1fr_1.2fr] lg:grid-cols-[1fr_1.3fr] gap-8 md:gap-10 items-start">
        <div>
          <h2 className="text-slate text-2xl md:text-3xl lg:text-4xl font-bold text-center md:text-left">
            Frequently Asked Questions
          </h2>
          <p className="mt-4 text-light-blue text-center md:text-left">
            {pageTitle
              ? `Common questions about ${pageTitle} from NYC facility managers.`
              : "Quick answers before you book."}
          </p>
          <Image
            src={faqImage}
            width={487}
            height={320}
            sizes="(min-width: 768px) 40vw, 0px"
            alt="Commercial cleaning crew at work"
            className="hidden md:block w-full max-h-80 object-cover rounded-2xl mt-8"
          />
        </div>

        <div className="border-b border-light-blue/30">
          {faqs.map((faq, i) => {
            const isOpen = open === i;
            const panelId = `${baseId}-panel-${i}`;
            return (
              <div key={i} className="border-t border-light-blue/30">
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? -1 : i)}
                    className="w-full flex items-center justify-between gap-4 text-left cursor-pointer py-5 md:py-6 text-lg lg:text-xl font-semibold text-slate leading-[140%]"
                  >
                    <span>{faq.question}</span>
                    <Icon
                      icon="material-symbols:play-arrow-rounded"
                      width="24"
                      height="24"
                      className={`shrink-0 transition-transform duration-300 ${isOpen ? "rotate-90 text-red" : ""}`}
                    />
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-hidden={!isOpen}
                  className={`grid transition-[grid-template-rows] duration-300 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                >
                  <div className="overflow-hidden">
                    <p className="bg-slate text-white text-sm sm:text-base md:text-lg leading-relaxed px-6 py-4 mb-5 rounded-xl">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
