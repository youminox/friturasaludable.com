import { AMAZON_TAG_ES, AMAZON_TAG_US, type AmazonStoreRegion } from "@/lib/amazon";

export const AMAZON_PRODUCTS_ENDPOINT =
  "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/amazon-products";

const ASIN_RE = /^[A-Z0-9]{10}$/;
const CACHE_TTL_MS = 5 * 60 * 1000;
const DEFAULT_TIMEOUT_MS = 8000;

export interface AmazonLiveItem {
  asin: string;
  country: string;
  partner_tag: string;
  marketplace: string;
  title: string | null;
  detail_page_url: string | null;
  image_large_url: string | null;
  image_medium_url: string | null;
  price_amount: number | null;
  price_currency: string | null;
  price_display: string | null;
  savings_amount: number | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  availability_type: string | null;
  availability_message: string | null;
  is_buy_box_winner: boolean | null;
  merchant_name: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
  fetched_at: string;
  expires_at: string;
}

export interface AmazonVariation {
  asin: string;
  title: string | null;
  label: string;
  attributes: Record<string, string>;
  detail_page_url: string;
  image_url: string | null;
  price_amount: number | null;
  price_display: string | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
}

export interface AmazonBundleResponse {
  ok: boolean;
  live: boolean;
  country: AmazonStoreRegion;
  partner_tag: string;
  reason?: string;
  items: Record<string, AmazonLiveItem>;
  searches: Record<string, AmazonLiveItem[]>;
  dimensions: string[];
  variations: AmazonVariation[];
}

export interface AmazonVariationsResponse {
  ok: boolean;
  live: boolean;
  country: AmazonStoreRegion;
  partner_tag: string;
  asin: string;
  reason?: string;
  dimensions: string[];
  variations: AmazonVariation[];
}

export interface AmazonBundleRequest {
  asins?: string[];
  searchQueries?: string[];
  variationAsin?: string;
  country?: AmazonStoreRegion;
  partnerTag?: string;
}

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

const bundleCache = new Map<string, CacheEntry<AmazonBundleResponse>>();
const bundleInFlight = new Map<string, Promise<AmazonBundleResponse>>();

const variationsCache = new Map<string, CacheEntry<AmazonVariationsResponse>>();
const variationsInFlight = new Map<string, Promise<AmazonVariationsResponse>>();

export function isValidAsin(val?: string | null): val is string {
  return Boolean(val && ASIN_RE.test(val.trim().toUpperCase()));
}

export function ensurePartnerTag(
  url: string | null | undefined,
  region: AmazonStoreRegion = "ES"
): string | null {
  if (!url) return null;
  const tag = region === "ES" ? AMAZON_TAG_ES : AMAZON_TAG_US;
  try {
    const parsed = new URL(url);
    parsed.searchParams.set("tag", tag);
    return parsed.toString();
  } catch {
    return url;
  }
}

export function formatFetchedAtES(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  try {
    return new Intl.DateTimeFormat("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 16).replace("T", " ");
  }
}

function emptyBundle(
  country: AmazonStoreRegion,
  partnerTag: string,
  reason?: string
): AmazonBundleResponse {
  return {
    ok: false,
    live: false,
    country,
    partner_tag: partnerTag,
    reason,
    items: {},
    searches: {},
    dimensions: [],
    variations: [],
  };
}

export async function fetchAmazonBundle(
  req: AmazonBundleRequest
): Promise<AmazonBundleResponse> {
  const country: AmazonStoreRegion = req.country === "US" ? "US" : "ES";
  const partnerTag =
    req.partnerTag || (country === "ES" ? AMAZON_TAG_ES : AMAZON_TAG_US);

  const asins = Array.from(
    new Set(
      (req.asins || [])
        .map((a) => String(a || "").trim().toUpperCase())
        .filter((a) => ASIN_RE.test(a))
    )
  )
    .sort()
    .slice(0, 10);

  const searchQueries = Array.from(
    new Set(
      (req.searchQueries || [])
        .map((q) => String(q || "").trim())
        .filter(Boolean)
    )
  ).slice(0, 6);

  const variationAsin = isValidAsin(req.variationAsin)
    ? req.variationAsin.trim().toUpperCase()
    : "";

  if (asins.length === 0 && searchQueries.length === 0 && !variationAsin) {
    return emptyBundle(country, partnerTag, "empty_request");
  }

  const cacheKey = JSON.stringify({
    c: country,
    t: partnerTag,
    a: asins,
    q: searchQueries,
    v: variationAsin,
  });

  const now = Date.now();
  const cached = bundleCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  const existing = bundleInFlight.get(cacheKey);
  if (existing) return existing;

  const task = (async (): Promise<AmazonBundleResponse> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
    try {
      const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          action: "bundle",
          country,
          partner_tag: partnerTag,
          asins,
          search_queries: searchQueries,
          variation_asin: variationAsin || undefined,
        }),
      });
      if (!res.ok) {
        return emptyBundle(country, partnerTag, `http_${res.status}`);
      }
      const raw = (await res.json().catch(() => null)) as Partial<AmazonBundleResponse> | null;
      if (!raw || !raw.ok) {
        return emptyBundle(country, partnerTag, raw?.reason || "invalid_response");
      }
      const normalized: AmazonBundleResponse = {
        ok: true,
        live: Boolean(raw.live),
        country,
        partner_tag: raw.partner_tag || partnerTag,
        reason: raw.reason,
        items: raw.items || {},
        searches: raw.searches || {},
        dimensions: Array.isArray(raw.dimensions) ? raw.dimensions : [],
        variations: Array.isArray(raw.variations) ? raw.variations : [],
      };
      bundleCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        data: normalized,
      });
      return normalized;
    } catch {
      return emptyBundle(country, partnerTag, "network_error");
    } finally {
      clearTimeout(timer);
      bundleInFlight.delete(cacheKey);
    }
  })();

  bundleInFlight.set(cacheKey, task);
  return task;
}

export async function fetchAmazonVariations(
  asin: string,
  country: AmazonStoreRegion = "ES",
  partnerTag: string = AMAZON_TAG_ES
): Promise<AmazonVariationsResponse> {
  const cleanAsin = String(asin || "").trim().toUpperCase();
  const empty: AmazonVariationsResponse = {
    ok: false,
    live: false,
    country,
    partner_tag: partnerTag,
    asin: cleanAsin,
    dimensions: [],
    variations: [],
  };

  if (!ASIN_RE.test(cleanAsin)) return empty;

  const cacheKey = `${country}|${partnerTag}|${cleanAsin}`;
  const cached = variationsCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const existing = variationsInFlight.get(cacheKey);
  if (existing) return existing;

  const task = (async (): Promise<AmazonVariationsResponse> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
    try {
      const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          action: "variations",
          country,
          partner_tag: partnerTag,
          asin: cleanAsin,
        }),
      });
      if (!res.ok) return empty;
      const raw = (await res.json().catch(() => null)) as Partial<AmazonVariationsResponse> | null;
      if (!raw || !raw.ok) return empty;
      const normalized: AmazonVariationsResponse = {
        ok: true,
        live: Boolean(raw.live),
        country,
        partner_tag: raw.partner_tag || partnerTag,
        asin: cleanAsin,
        reason: raw.reason,
        dimensions: Array.isArray(raw.dimensions) ? raw.dimensions : [],
        variations: Array.isArray(raw.variations) ? raw.variations : [],
      };
      variationsCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        data: normalized,
      });
      return normalized;
    } catch {
      return empty;
    } finally {
      clearTimeout(timer);
      variationsInFlight.delete(cacheKey);
    }
  })();

  variationsInFlight.set(cacheKey, task);
  return task;
}
