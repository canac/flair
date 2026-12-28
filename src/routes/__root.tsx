import type { ReactNode } from "react";
import { createRootRoute, HeadContent, Link, Scripts } from "@tanstack/react-router";
import stylesCss from "@/styles.css?url";
import rootCss from "./__root.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
      { name: "referrer", content: "no-referrer" },
      { title: "Flair" },
      // Light mode --theme-primary, matching public/icon.svg and public/manifest.webmanifest
      { name: "theme-color", content: "#f97316" },
    ],
    links: [
      { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/icon-512.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "stylesheet", href: stylesCss },
      { rel: "stylesheet", href: rootCss },
    ],
  }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <nav className="navbar">
          <div className="navbar-inner">
            <Link to="/" className="navbar-brand">
              Flair
            </Link>
          </div>
        </nav>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
