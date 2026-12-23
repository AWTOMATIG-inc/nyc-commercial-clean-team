// FAQ rules for the CMS landing pages, shared by the API, the dashboard form
// and the public page. A page has either no FAQs or exactly 3 complete ones.
export const FAQ_COUNT = 3;
// Close to the homepage FAQ lengths (longest: 51-char question, 270-char answer).
export const FAQ_QUESTION_MAX = 60;
export const FAQ_ANSWER_MAX = 300;

const clean = (list) =>
  (Array.isArray(list) ? list : []).map((f) => ({
    question: String(f?.question ?? "").trim(),
    answer: String(f?.answer ?? "").trim(),
  }));

// Returns { faqs } with [] or 3 trimmed pairs, or { error } for bad input.
export const normalizeFaqs = (raw) => {
  let list = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      return { error: "FAQs are not valid JSON" };
    }
  }
  if (!Array.isArray(list)) return { error: "FAQs must be a list" };
  const faqs = clean(list).filter((f) => f.question || f.answer);
  if (faqs.length === 0) return { faqs: [] };
  if (faqs.length !== FAQ_COUNT || faqs.some((f) => !f.question || !f.answer)) {
    return { error: `Fill in all ${FAQ_COUNT} questions and answers, or leave all empty` };
  }
  if (faqs.some((f) => f.question.length > FAQ_QUESTION_MAX || f.answer.length > FAQ_ANSWER_MAX)) {
    return {
      error: `FAQ question max ${FAQ_QUESTION_MAX} and answer max ${FAQ_ANSWER_MAX} characters`,
    };
  }
  return { faqs };
};

// The FAQs to show on a page, or [] when the page has none (or an incomplete set).
export const pageFaqs = (page) => {
  const faqs = clean(page?.faqs).filter((f) => f.question && f.answer);
  return faqs.length === FAQ_COUNT ? faqs : [];
};
