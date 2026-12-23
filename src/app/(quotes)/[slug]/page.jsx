import ButtonSolid from "@/components/ButtonSolid";
import ChatCategorySync from "@/components/chat/ChatCategorySync";
import Counter from "@/components/Counter";
import ImageComparisonSlider from "@/components/ImageComparisonSlider";
import ManagerReview from "@/components/quote/ManagerReview";
import PageContentSection from "@/components/quote/PageContentSection";
import PageFAQs from "@/components/quote/PageFAQs";
import { pageFaqs } from "@/utility/pageFaqs";
import ProfessionalCareServices from "@/components/quote/ProfessionalCareServices";
import QuoteForm from "@/components/quote/QuoteForm";
import { getFeedback } from "@/utility/getFeedback";
import RelatedPages from "@/components/quote/RelatedPages";
import { getPageBySlug, getPages } from "@/utility/getPages";
import { getRelatedPages } from "@/utility/relatedPages";
import { Icon } from "@iconify/react";
import { notFound } from "next/navigation";
import { cache } from "react";

const getCachedPage = cache(async (slug) => getPageBySlug(slug));

// Borough variants of a service share the same CMS title, so the location is
// taken from the slug and added to the meta title only (page copy stays as is).
const LOCATIONS = [
  ["staten-island", "Staten Island"],
  ["long-island", "Long Island"],
  ["manhattan", "Manhattan"],
  ["brooklyn", "Brooklyn"],
  ["queens", "Queens"],
  ["bronx", "Bronx"],
  ["nyc", "NYC"],
];

const metaTitle = (title, slug) => {
  const location = LOCATIONS.find(([key]) => slug.includes(key))?.[1];
  if (!location || title.toLowerCase().includes(location.toLowerCase())) return title;
  return `${title} ${location}`;
};

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const pageDetail = await getCachedPage(slug);
  if (!pageDetail) return {};
  const url = `https://nyccleantinc.com/${slug}`;
  const title = metaTitle(pageDetail.title, slug);
  return {
    title: `${title} | nyccleantinc`,
    description: pageDetail.shortDescription,
    alternates: { canonical: url },
    openGraph: { url, title, description: pageDetail.shortDescription },
  };
}

export default async function Quotes({ params }) {
  const { slug } = await params;
  const [feedbacks, pageDetail, allPages] = await Promise.all([
    getFeedback(slug, 9),
    getCachedPage(slug),
    getPages(),
  ]);
  if (!pageDetail) {
    notFound();
  }
  // Keep every before/after item. A caption that is still placeholder text is
  // dropped, so the images show without it.
  const isPlaceholder = (text) => /lorem|ipsum|loram|ipsam|placeholder/i.test(text || "");
  const facilities = (pageDetail.facilities || []).map((item) => ({
    ...item,
    title: isPlaceholder(item.title) ? "" : item.title,
  }));
  const faqs = pageFaqs(pageDetail);
  const related = getRelatedPages(slug, allPages.map((p) => p.pageName));
const imageUrl = `/api/uploads/page/${pageDetail?.bannerImage}`;

  return (
    <main>
      <ChatCategorySync slug={slug} />
      <section
        style={{
          backgroundImage: `linear-gradient(
      to right,
      rgba(29, 47, 100, 0.9),
      rgba(29, 47, 100, 0.4)
    ),
    url('${imageUrl}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
        className="relative mt-6  bg-cover bg-center bg-no-repeat w-full h-300 md:h-260 lg:h-200 xl:h-250 "
      >
        
        <div className="flex items-center w-full h-full absolute top-0 left-0">
          <div className="container grid lg:grid-cols-2 items-center gap-10 md:gap-15 xl:gap-25  text-white">
            <div>
              <p className="text-sm border border-white font-medium w-fit px-5 py-1.5 rounded-full">
                {pageDetail.title}
              </p>
              <h1 className="text-[23px] lg:text-5xl leading-[120%] font-medium my-6 md:my-8">
                {pageDetail.subTitle}
              </h1>
              <p className="text-base md:text-lg max-w-3xl mt-4">
                {pageDetail.shortDescription}
              </p>
              <div className="mt-6 md:mt-12">
                <div className="grid grid-cols-2 items-start gap-4 md:w-4/5   gap-y-4 ">
                  {pageDetail.features.map((item, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <Icon icon="ix:success" width={17} height={17} />{" "}
                      <span className="flex-1 relative -top-0.5 text-sm md:text-base">
                        {item.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <a href="tel:+16313817252" className="block mt-10">
                <ButtonSolid>Call Now (631) 381-7252</ButtonSolid>
              </a>
            </div>
            <div>
              <QuoteForm pageName={slug} />
            </div>
          </div>
        </div>
      </section>
      <section className="bg-slate text-white">
        <div className="grid grid-cols-2 md:grid-cols-4 p-10">
          {pageDetail.stats.map((item, id) => (
            <div
              key={item.id}
              className={` px-4 py-4 md:py-0 flex-col items-center justify-center text-center border-white/20  ${pageDetail.stats.length - 1 === id ? "" : " border-r border-b md:border-b-0"} ${pageDetail.stats.length - 2 === id ? "border-b-0" : " "} ${pageDetail.stats.length - 3 === id ? "border-r-0 md:border-r" : " "}`}
            >
              <Counter
                value={item.number}
                sign={item.suffix}
                className="text-3xl sm:text-4xl font-bold whitespace-pre-wrap"
              />
              <p className="text-xs  font-medium  mt-2 text-white/40">
                {item.title}
              </p>
            </div>
          ))}
        </div>
      </section>

      <PageContentSection
        title={pageDetail.contentTitle}
        body={pageDetail.contentBody}
      />

      {facilities.length > 0 && (
      <section className="container mt-10 md:mt-14 lg:mt-20">
        <div className="text-center">
          <h2 className="text-slate text-2xl md:text-3xl lg:text-4xl font-bold">
            See the Difference We Make
          </h2>
          <p className="mt-4">
            Real results from real NYC facilities we service.
          </p>
        </div>

        <div className=" grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mt-12">
          {facilities.map((item) => (
            <div key={item.id}>
              <ImageComparisonSlider
                beforeImage={`/api/uploads/page/${item.beforeImage}`}
                afterImage={`/api/uploads/page/${item.afterImage}`}
                altBefore={`${item.title || "Facility"} before`}
                altAfter={`${item.title || "Facility"} after`}
              />
              {item.title && (
                <p className="text-sm  font-bold  py-6 text-center">
                  {item.title}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
      )}
      <ManagerReview feedbacks={feedbacks} />
      <RelatedPages {...related} />
      <ProfessionalCareServices />
      {faqs.length > 0 && (
        <>
          <PageFAQs faqs={faqs} pageTitle={pageDetail.title} />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: faqs.map((f) => ({
                  "@type": "Question",
                  name: f.question,
                  acceptedAnswer: { "@type": "Answer", text: f.answer },
                })),
              }).replace(/</g, "\\u003c"),
            }}
          />
        </>
      )}
    </main>
  );
}
