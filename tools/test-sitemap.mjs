import assert from "node:assert/strict";
import test from "node:test";
import { validateSitemap } from "./validate-sitemap.mjs";

const base = "https://hfabro.github.io/operations-automation-portfolio/";
const excluded = '<head><meta name="robots" content="noindex"></head>';
const canonical = url => `<head><link rel="canonical" href="${url}"></head>`;
const entry = url => `<url><loc>${url}</loc></url>`;
const sitemap = entries => '<?xml version="1.0" encoding="UTF-8"?>' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + entries.join("") + "</urlset>";

function fixture() {
  const routes = ["", "example/", "article.html", "resume/", "404.html"].map(url => ({ url }));
  const pages = new Map([
    ["index.html", canonical(base)],
    ["example/index.html", canonical(base + "example/")],
    ["article.html", canonical(base + "article.html")],
    ["resume/index.html", excluded],
    ["404.html", excluded],
  ]);
  const entries = [base, base + "example/", base + "article.html"].map(entry);
  return { routes, pages, entries };
}

function issues({ routes, pages, entries }) {
  const messages = [];
  validateSitemap(sitemap(entries), routes, file => pages.get(file),
    (file, message) => messages.push(`${file}: ${message}`));
  return messages;
}

for (const url of ["enterprise/production-pilot/", "enterprise/production-pilot/disruption/", "enterprise/production-pilot/delivery-risk/", "enterprise/production-pilot/customer-delivery/", "enterprise/living-plant/", "demos/contractor-intake/", "demos/condition-to-action/", "work/facility-utility-tracing/review.html"]) test("the audited route stays noindex and out of the sitemap: " + url, () => {
  const input = fixture();
  const file = url.endsWith("/") ? url + "index.html" : url;
  input.routes.push({ url });
  input.pages.set(file, excluded);
  assert.deepEqual(issues(input), []);
  input.entries.push(entry(base + url));
  assert.deepEqual(issues(input), [`sitemap.xml: unexpected sitemap URL (outside the admitted canonical catalog): ${base}${url}`]);
  input.entries.pop();
  input.pages.set(file, canonical(base + url));
  assert.deepEqual(issues(input), [file + ": intentionally excluded catalog page must remain noindex"]);
});

test("catalog membership tracks new routes and resolves directory and file pages", () => {
  const input = fixture();
  assert.deepEqual(issues(input), []);
  input.routes.push({ url: "added/" });
  input.pages.set("added/index.html", canonical(base + "added/"));
  assert.deepEqual(issues(input), [`sitemap.xml: missing sitemap URL: ${base}added/`]);
  input.entries.push(entry(base + "added/"));
  assert.deepEqual(issues(input), []);
});

for (const [name, modify, diagnostic] of [
  ["removed URL", ({ entries }) => entries.pop(), /missing sitemap URL: .*article\.html$/],
  ["duplicate URL", ({ entries }) => entries.push(entries[0]), /duplicate sitemap URL/],
  ["excluded resume", ({ entries }) => entries.push(entry(base + "resume/")), /unexpected sitemap URL/],
  ["excluded 404", ({ entries }) => entries.push(entry(base + "404.html")), /unexpected sitemap URL/],
  ["preview source", ({ entries }) => entries.push(entry(base + "tools/bi-prototype/preview/")), /unexpected sitemap URL/],
  ["wrong canonical", ({ pages }) => pages.set("example/index.html", canonical(base + "example/index.html")), /expected exactly one canonical URL/],
  ["missing noindex", ({ pages }) => pages.set("404.html", canonical(base + "404.html")), /must remain noindex/],
  ["noindex on indexable page", ({ pages }) => pages.set("article.html", excluded), /indexable catalog page declares noindex/],
  ["foreign origin", ({ entries }) => entries.push(entry("https://example.com/")), /noncanonical sitemap URL/],
  ["query parameter", ({ entries }) => entries.push(entry(base + "?x=1")), /noncanonical sitemap URL/],
  ["fragment", ({ entries }) => entries.push(entry(base + "#section")), /noncanonical sitemap URL/],
  ["wrong project path", ({ entries }) => entries.push(entry("https://hfabro.github.io/example/")), /noncanonical sitemap URL/],
  ["malformed entry", ({ entries }) => entries.push("<url><loc>" + base + "</url>"), /malformed or unsupported sitemap entry/],
  ["unrecognized element", ({ entries }) => entries.push("<url><loc>" + base + "</loc><lastmod>2026-12-05</lastmod></url>"), /malformed or unsupported sitemap entry/],
]) {
  test(`rejects ${name}`, () => {
    const input = fixture();
    modify(input);
    assert.match(issues(input).join("\n"), diagnostic);
  });
}
