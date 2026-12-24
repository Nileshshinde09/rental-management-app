import Link from "next/link";
const CURRENT_YEAR = new Date().getFullYear();
const columns = [
  {
    title: "Product",
    links: ["Features", "Pricing", "Security", "Changelog"],
  },
  {
    title: "Company",
    links: ["About", "Blog", "Careers", "Contact"],
  },
  {
    title: "Legal",
    links: ["Privacy", "Terms", "Cookie policy"],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-border/40 bg-muted/20">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground text-sm font-bold">
                T
              </span>
              <span className="text-lg font-semibold">Tenancy</span>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Tenancy management without the chaos.
            </p>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-sm font-semibold">{col.title}</h3>
              <ul className="mt-3 space-y-2">
                {col.links.map((link) => (
                  <li key={link}>
                    <Link
                      href="#"
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border/40 pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {CURRENT_YEAR} Tenancy. All rights reserved.</p>
          <p>Built for landlords who care about the details.</p>
        </div>
      </div>
    </footer>
  );
}
