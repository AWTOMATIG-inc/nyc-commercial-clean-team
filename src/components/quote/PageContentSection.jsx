// Optional local-content block on the 74 CMS pages. Plain text only: a blank
// line starts a new paragraph. Renders nothing when both fields are empty.
export default function PageContentSection({ title, body }) {
  const heading = (title || "").trim();
  const paragraphs = (body || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (!heading && paragraphs.length === 0) return null;

  return (
    <section className="container mt-10 md:mt-14 lg:mt-20">
      {heading && (
        <h2 className="text-slate text-2xl md:text-3xl lg:text-4xl font-bold text-center">
          {heading}
        </h2>
      )}
      {paragraphs.length > 0 && (
        <div
          className={`space-y-4 ${heading ? "mt-6" : ""}`}
        >
          {paragraphs.map((p, i) => (
            <p
              key={i}
              className="text-slate/80 leading-relaxed text-base md:text-lg text-justify hyphens-auto"
            >
              {p}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
