import * as yup from "yup";
import { normalizeFaqs } from "@/utility/pageFaqs";
export const pageYupSchema = () =>
  yup
    .object({
      pageName: yup.string().required("Page Name is required"),
      title: yup.string().required("Title is required"),
      subTitle: yup.string().required("SubTitle is required"),
      shortDescription: yup
        .string()
        .required("Short description is required")
        .min(5, "Short description must be at least 5 character"),
      contentTitle: yup
        .string()
        .max(70, "Heading must be 70 characters or fewer"),
      contentBody: yup
        .string()
        .max(2000, "Body must be 2000 characters or fewer"),
      // Same rule as the API: all 3 FAQs filled in, or all empty.
      faqs: yup
        .array()
        .test("faqs-complete", function (value) {
          const { error } = normalizeFaqs(value || []);
          return error ? this.createError({ message: error }) : true;
        }),
    })
    .required();
