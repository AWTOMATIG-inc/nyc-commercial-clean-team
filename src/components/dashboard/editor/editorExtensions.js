// What the blog editor understands. Anything not listed here is dropped when an
// article is edited, so check old posts before removing something.
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import { TableKit } from "@tiptap/extension-table";
import TextAlign from "@tiptap/extension-text-align";
import { BackgroundColor, Color, TextStyle } from "@tiptap/extension-text-style";
import Youtube from "@tiptap/extension-youtube";
import StarterKit from "@tiptap/starter-kit";

const OWN_SITE = /^https?:\/\/(?:www\.)?nyccleantinc\.com(?:[/?#]|$)/i;
const isExternal = (href) => /^https?:\/\//i.test(href || "") && !OWN_SITE.test(href);

// External links open in a new tab, links to our own pages don't.
const BlogLink = Link.extend({
  renderHTML({ HTMLAttributes, ...rest }) {
    const attributes = { ...HTMLAttributes };
    if (isExternal(attributes.href)) {
      attributes.target ??= "_blank";
      attributes.rel ??= "noopener noreferrer";
    }
    return this.parent({ HTMLAttributes: attributes, ...rest });
  },
});

// Only images uploaded to this site. Pictures inside pasted text point to other
// websites or hold the whole file as text.
const BlogImage = Image.extend({
  parseHTML() {
    return [
      { tag: 'img[src^="/api/uploads/"]' },
      { tag: 'img[src^="https://nyccleantinc.com/api/uploads/"]' },
    ];
  },
});

// Some older posts have the color on the bold or link tag itself, not on a span.
const BlogTextStyle = TextStyle.extend({
  parseHTML() {
    return [
      ...this.parent(),
      ...["strong", "b", "em", "i", "u", "a"].map((tag) => ({
        tag: `${tag}[style*="color"]`,
        priority: 60,
        consuming: false,
      })),
    ];
  },
});

export const contentExtensions = [
  // No H1: the article title is the page's only H1.
  StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: false, codeBlock: false }),
  BlogLink.configure({
    openOnClick: false,
    autolink: false,
    // Tiptap's defaults add nofollow and a new tab to every link.
    HTMLAttributes: { target: null, rel: null, class: null },
  }),
  BlogImage.configure({
    resize: {
      enabled: true,
      directions: ["top-left", "top-right", "bottom-left", "bottom-right"],
      minWidth: 100,
      minHeight: 50,
      alwaysPreserveAspectRatio: true,
    },
  }),
  TableKit.configure({ table: { resizable: false, renderWrapper: true } }),
  TextAlign.configure({ types: ["heading", "paragraph"] }),
  // No color buttons, but colors in older posts are kept.
  BlogTextStyle,
  Color,
  BackgroundColor,
  Youtube.configure({ nocookie: true, width: 640, height: 360 }),
];

// Heading levels the editor doesn't have become the nearest one it has.
export const fixHeadings = (html) =>
  (html || "").replace(/<(\/?)h1\b/gi, "<$1h2").replace(/<(\/?)h[56]\b/gi, "<$1h4");

// Pasted text takes the site's own colors. Copies made inside the editor
// (data-pm-slice) are left alone.
export const cleanPastedHtml = (html) => {
  if (/data-pm-slice/.test(html)) return html;
  const { body } = new DOMParser().parseFromString(fixHeadings(html), "text/html");
  body.querySelectorAll("[style]").forEach((element) => {
    ["color", "background", "background-color"].forEach((name) =>
      element.style.removeProperty(name),
    );
  });
  return body.innerHTML;
};
