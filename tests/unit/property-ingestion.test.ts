import assert from "node:assert/strict";
import test from "node:test";
import { ingestListingFromUrl } from "@/features/properties/property-ingestion-service";

const LISTING_HTML = `
  <html>
    <head>
      <title>12 Smith Street, North Beach WA 6020</title>
      <meta property="og:title" content="12 Smith Street, North Beach WA 6020" />
      <meta property="og:description" content="A bright 3 bed 2 bath coastal home with room for 2 cars." />
      <meta property="og:image" content="https://images.example.com/hero.jpg" />
    </head>
    <body>
      <main>
        3 bed 2 bath 2 car house with land size 430 sqm
      </main>
    </body>
  </html>
`;

function getRequestUrl(input: RequestInfo | URL) {
  if (typeof input === "string") {
    return input;
  }

  if (input instanceof URL) {
    return input.toString();
  }

  return input.url;
}

function createJsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

void test("invalid listing URL falls straight back to manual draft metadata", async (t) => {
  const originalFetch = globalThis.fetch;
  const originalProvider = process.env.PROPERTY_INGESTION_PROVIDER;
  const originalFirecrawlApiKey = process.env.FIRECRAWL_API_KEY;

  t.after(() => {
    globalThis.fetch = originalFetch;
    process.env.PROPERTY_INGESTION_PROVIDER = originalProvider;
    process.env.FIRECRAWL_API_KEY = originalFirecrawlApiKey;
  });

  process.env.PROPERTY_INGESTION_PROVIDER = "direct,firecrawl";
  delete process.env.FIRECRAWL_API_KEY;

  const result = await ingestListingFromUrl("not-a-url");

  assert.equal(result.metadata.providerUsed, "url-fallback");
  assert.equal(result.metadata.attemptedProviders.length, 0);
  assert.match(result.draft.warnings[0] ?? "", /valid listing URL/i);
});

void test("direct fetch success returns a parsed draft without escalating", async (t) => {
  const originalFetch = globalThis.fetch;
  const originalProvider = process.env.PROPERTY_INGESTION_PROVIDER;
  const originalFirecrawlApiKey = process.env.FIRECRAWL_API_KEY;

  t.after(() => {
    globalThis.fetch = originalFetch;
    process.env.PROPERTY_INGESTION_PROVIDER = originalProvider;
    process.env.FIRECRAWL_API_KEY = originalFirecrawlApiKey;
  });

  process.env.PROPERTY_INGESTION_PROVIDER = "direct,firecrawl";
  delete process.env.FIRECRAWL_API_KEY;

  globalThis.fetch = async () =>
    new Response(LISTING_HTML, {
      status: 200,
      headers: {
        "Content-Type": "text/html",
      },
    });

  const result = await ingestListingFromUrl(
    "https://www.domain.com.au/property-house-wa-north+beach-123456789",
  );

  assert.equal(result.metadata.providerUsed, "direct-fetch");
  assert.equal(result.metadata.attemptedProviders.length, 1);
  assert.equal(result.metadata.attemptedProviders[0]?.parseStatus, "success");
  assert.equal(result.draft.parseStatus, "success");
  assert.equal(result.draft.addressLine, "12 Smith Street");
  assert.equal(result.draft.suburb, "North Beach");
});

void test("firecrawl backup recovers after direct fetch is blocked", async (t) => {
  const originalFetch = globalThis.fetch;
  const originalProvider = process.env.PROPERTY_INGESTION_PROVIDER;
  const originalFirecrawlApiKey = process.env.FIRECRAWL_API_KEY;

  t.after(() => {
    globalThis.fetch = originalFetch;
    process.env.PROPERTY_INGESTION_PROVIDER = originalProvider;
    process.env.FIRECRAWL_API_KEY = originalFirecrawlApiKey;
  });

  process.env.PROPERTY_INGESTION_PROVIDER = "direct,firecrawl";
  process.env.FIRECRAWL_API_KEY = "test-firecrawl-key";

  globalThis.fetch = async (input) => {
    const requestUrl = getRequestUrl(input);

    if (requestUrl.includes("api.firecrawl.dev")) {
      return createJsonResponse({
        success: true,
        data: {
          html: LISTING_HTML,
        },
      });
    }

    return new Response("blocked", {
      status: 403,
      headers: {
        "Content-Type": "text/html",
      },
    });
  };

  const result = await ingestListingFromUrl(
    "https://www.realestate.com.au/property-house-wa-north+beach-150552640",
  );

  assert.equal(result.metadata.providerUsed, "firecrawl");
  assert.equal(result.metadata.attemptedProviders.length, 2);
  assert.equal(result.metadata.attemptedProviders[0]?.provider, "direct-fetch");
  assert.equal(result.metadata.attemptedProviders[0]?.outcome, "failed");
  assert.equal(result.metadata.attemptedProviders[1]?.provider, "firecrawl");
  assert.equal(result.metadata.attemptedProviders[1]?.outcome, "success");
  assert.equal(result.draft.parseStatus, "success");
  assert.match(result.draft.warnings[0] ?? "", /firecrawl backup source/i);
});

void test("url fallback still works when direct fetch fails and firecrawl is unconfigured", async (t) => {
  const originalFetch = globalThis.fetch;
  const originalProvider = process.env.PROPERTY_INGESTION_PROVIDER;
  const originalFirecrawlApiKey = process.env.FIRECRAWL_API_KEY;

  t.after(() => {
    globalThis.fetch = originalFetch;
    process.env.PROPERTY_INGESTION_PROVIDER = originalProvider;
    process.env.FIRECRAWL_API_KEY = originalFirecrawlApiKey;
  });

  process.env.PROPERTY_INGESTION_PROVIDER = "direct,firecrawl";
  delete process.env.FIRECRAWL_API_KEY;

  globalThis.fetch = async () =>
    new Response("blocked", {
      status: 429,
      headers: {
        "Content-Type": "text/html",
      },
    });

  const result = await ingestListingFromUrl(
    "https://www.realestate.com.au/property-house-wa-north+beach-150552640",
  );

  assert.equal(result.metadata.providerUsed, "url-fallback");
  assert.equal(result.metadata.attemptedProviders.length, 2);
  assert.equal(result.metadata.attemptedProviders[1]?.outcome, "skipped");
  assert.equal(result.draft.parseStatus, "partial");
  assert.equal(result.draft.propertyType, "House");
  assert.equal(result.draft.suburb, "North Beach");
});
