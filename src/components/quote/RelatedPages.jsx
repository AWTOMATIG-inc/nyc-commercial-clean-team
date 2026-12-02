import { Icon } from "@iconify/react";
import Link from "next/link";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate";

function Card({ title, children }) {
  return (
    <div className="rounded-xl border border-light-blue/30 bg-white shadow-sm p-6 md:p-8">
      <h3 className="text-xl font-bold text-slate">{title}</h3>
      {children}
    </div>
  );
}

// Boroughs are short names, so they read best as wrapping chips.
function ChipGroup({ title, links }) {
  if (!links.length) return null;
  return (
    <Card title={title}>
      <ul className="mt-5 flex flex-wrap gap-3">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              title={link.fullLabel}
              aria-label={link.fullLabel}
              className={`inline-flex min-h-11 items-center rounded-full border border-slate/20 px-5 text-sm font-bold text-slate transition-colors duration-300 hover:bg-slate hover:text-white ${focusRing}`}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// Service names are longer, so they get full-width rows in two columns.
function RowGroup({ title, links }) {
  if (!links.length) return null;
  return (
    <Card title={title}>
      <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6">
        {links.map((link) => (
          <li key={link.href} className="border-b border-slate/10">
            <Link
              href={link.href}
              title={link.fullLabel}
              aria-label={link.fullLabel}
              className={`group flex min-h-11 items-center justify-between gap-3 py-2 text-sm font-bold text-slate/80 transition-colors duration-300 hover:text-slate ${focusRing}`}
            >
              <span>{link.label}</span>
              <Icon
                icon="lucide:arrow-right"
                width={16}
                height={16}
                aria-hidden="true"
                className="shrink-0 transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export default function RelatedPages({ sameService, sameLocation, location }) {
  if (!sameService.length && !sameLocation.length) return null;
  return (
    <section className="container my-10 md:my-14 lg:my-20">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <ChipGroup title="Also serving" links={sameService} />
        <RowGroup title={`More services in ${location}`} links={sameLocation} />
      </div>
    </section>
  );
}
