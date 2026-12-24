const project = new URL("https://hfabro.github.io/operations-automation-portfolio/");
// These pilot routes are discoverable through Aster Works but stay noindex.
const excluded = new Set(["resume/", "404.html", "leadership/", "walkthrough/", "enterprise/production-pilot/",
  "enterprise/production-pilot/disruption/", "enterprise/production-pilot/delivery-risk/", "enterprise/production-pilot/customer-delivery/", "enterprise/living-plant/", "demos/contractor-intake/", "demos/condition-to-action/", "work/facility-utility-tracing/review.html"]);

function attributes(tag) {
  return Object.fromEntries(Array.from(
    tag.matchAll(/\s([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g),
    ([, name, doubleQuoted, singleQuoted]) => [name.toLowerCase(), doubleQuoted ?? singleQuoted]
  ));
}

export function validateSitemap(xml, routes, readPage, report) {
  const admitted = new Set();
  for (const { url: route } of routes) {
    const file = route === "" || route.endsWith("/") ? route + "index.html" : route;
    const expected = new URL(route, project).href;
    const html = readPage(file);
    if (html === undefined) {
      report(file, "catalog page is missing");
      continue;
    }
    const head = html.replace(/<!--[\s\S]*?-->/g, "").match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? "";
    const noindex = Array.from(head.matchAll(/<meta\b[^>]*>/gi), ([tag]) => attributes(tag))
      .some(({ name, content }) => name?.toLowerCase() === "robots" &&
        content?.toLowerCase().split(/[\s,]+/).some(directive => ["noindex", "none"].includes(directive)));
    if (excluded.has(route)) {
      if (!noindex) report(file, "intentionally excluded catalog page must remain noindex");
      continue;
    }

    admitted.add(expected);
    if (noindex) report(file, "indexable catalog page declares noindex");
    const canonicals = Array.from(head.matchAll(/<link\b[^>]*>/gi), ([tag]) => attributes(tag))
      .filter(({ rel }) => rel?.toLowerCase().split(/\s+/).includes("canonical"));
    if (canonicals.length !== 1 || canonicals[0].href !== expected) {
      report(file, `expected exactly one canonical URL: ${expected}`);
    }
  }

  const body = xml.match(/^\s*<\?xml version="1\.0" encoding="UTF-8"\?>\s*<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">([\s\S]*)<\/urlset>\s*$/)?.[1];
  if (body === undefined) {
    report("sitemap.xml", "malformed or unsupported sitemap envelope");
    return;
  }

  const entry = /\s*<url>\s*<loc>([^\s<>&]+)<\/loc>\s*(?:<priority>(?:0(?:\.\d+)?|1(?:\.0+)?)<\/priority>\s*)?<\/url>/y;
  const seen = new Set();
  while (body.slice(entry.lastIndex).trim()) {
    const offset = entry.lastIndex;
    const match = entry.exec(body);
    if (!match) {
      report("sitemap.xml", `malformed or unsupported sitemap entry at offset ${offset}`);
      return;
    }
    const location = match[1];
    const parsed = URL.parse(location);
    if (!parsed || parsed.origin !== project.origin || !parsed.pathname.startsWith(project.pathname) ||
        parsed.href !== location || /[?#]/.test(location) || parsed.username || parsed.password) {
      report("sitemap.xml", `noncanonical sitemap URL: ${location}`);
    } else if (!admitted.has(location)) {
      report("sitemap.xml", `unexpected sitemap URL (outside the admitted canonical catalog): ${location}`);
    }
    if (seen.has(location)) report("sitemap.xml", `duplicate sitemap URL: ${location}`);
    seen.add(location);
  }

  for (const expected of admitted) {
    if (!seen.has(expected)) report("sitemap.xml", `missing sitemap URL: ${expected}`);
  }
}
