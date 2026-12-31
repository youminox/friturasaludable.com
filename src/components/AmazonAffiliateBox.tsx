"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AMAZON_TAG_ES,
  buildAmazonSearchUrl,
  detectAmazonRegion,
  type AmazonStoreRegion,
} from "@/lib/amazon";
import {
  ensurePartnerTag,
  fetchAmazonBundle,
  fetchAmazonVariations,
  formatFetchedAtES,
  isValidAsin,
  type AmazonBundleResponse,
  type AmazonLiveItem,
  type AmazonVariation,
} from "@/lib/amazon-creators-client";

export interface AffiliateProductItem {
  name: string;
  badge?: string;
  queryES: string;
  queryUS: string;
  specs?: Record<string, string>;
  idealFor?: string;
  summary?: string;
  pros?: string[];
  cons?: string[];
  asin?: string;
  image?: string;
  ctaLabel?: string;
}

export type AffiliateBoxVariant = "full" | "compact" | "verdict" | "vs" | "showcase";

function ApplianceFallbackIcon({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-stone-400 ${
        compact ? "h-12 w-12" : "h-24 w-24"
      }`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className={compact ? "h-8 w-8" : "h-16 w-16"}
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="14" y="10" width="36" height="44" rx="8" />
        <path d="M14 26h36" />
        <circle cx="32" cy="18" r="3" />
        <path d="M24 38h16" />
        <path d="M27 44h10" />
        <path d="M22 54v3M42 54v3" />
      </svg>
    </div>
  );
}

function ProductPhotoFrame({
  src,
  alt,
  compact = false,
}: {
  src: string | null;
  alt: string;
  compact?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (compact) {
    return (
      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#efe7dc] bg-white p-1.5">
        {src && !failed ? (
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="max-h-full max-w-full object-contain"
          />
        ) : (
          <ApplianceFallbackIcon compact />
        )}
      </div>
    );
  }

  return (
    <div className="mb-3 flex h-44 sm:h-48 w-full items-center justify-center overflow-hidden rounded-xl border border-[#efe7dc] bg-white p-3">
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="max-h-full max-w-full object-contain transition-transform duration-300 hover:scale-[1.03]"
        />
      ) : (
        <ApplianceFallbackIcon />
      )}
    </div>
  );
}

interface ResolvedCardState {
  product: AffiliateProductItem;
  liveItem: AmazonLiveItem | null;
  alternatives: AmazonLiveItem[];
  variations: AmazonVariation[];
  activeVariation: AmazonVariation | null;
  photoUrl: string | null;
  url: string;
  isLivePrice: boolean;
  priceDisplay: string | null;
  listPriceDisplay: string | null;
  savingsPercentage: number | null;
  inStock: boolean;
  isOutOfStock: boolean;
  fetchedAt: string | null;
}

export default function AmazonAffiliateBox({
  products,
  heading = "Modelos y Equipamiento Recomendado en Amazon",
  variant = "full",
  subheading,
}: {
  products: AffiliateProductItem[];
  heading?: string;
  variant?: AffiliateBoxVariant;
  subheading?: string;
}) {
  const [region, setRegion] = useState<AmazonStoreRegion>("ES");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [bundle, setBundle] = useState<AmazonBundleResponse | null>(null);
  const [variationsByAsin, setVariationsByAsin] = useState<Record<string, AmazonVariation[]>>({});
  const [selectedVariationByIdx, setSelectedVariationByIdx] = useState<Record<number, string>>({});
  const [oosFallbackSearches, setOosFallbackSearches] = useState<Record<string, AmazonLiveItem[]>>({});

  useEffect(() => {
    setRegion(detectAmazonRegion());
  }, []);

  const productSignature = useMemo(
    () =>
      (products || [])
        .map((p) => `${p.asin || ""}|${p.queryES || ""}|${p.name}`)
        .join("||"),
    [products]
  );

  // Fetch Amazon Creators API ES bundle (GetItems + SearchItems + GetVariations)
  useEffect(() => {
    if (region !== "ES" || !products || products.length === 0) return;

    let cancelled = false;
    const asins: string[] = [];
    const searchQueries: string[] = [];
    let leadVariationAsin = "";

    const slice = variant === "compact" ? products.slice(0, 2) : products;

    for (const p of slice) {
      if (isValidAsin(p.asin)) {
        const clean = p.asin.trim().toUpperCase();
        if (!asins.includes(clean)) asins.push(clean);
        if (!leadVariationAsin) leadVariationAsin = clean;
      } else if (p.queryES && !searchQueries.includes(p.queryES.trim())) {
        searchQueries.push(p.queryES.trim());
      }
    }

    fetchAmazonBundle({
      asins: asins.slice(0, 10),
      searchQueries: searchQueries.slice(0, 6),
      variationAsin: leadVariationAsin || undefined,
      country: "ES",
      partnerTag: AMAZON_TAG_ES,
    }).then((res) => {
      if (cancelled) return;
      setBundle(res);
      if (leadVariationAsin && res.variations.length > 0) {
        setVariationsByAsin((prev) => ({
          ...prev,
          [leadVariationAsin]: res.variations,
        }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [region, variant, productSignature, products]);

  // Fetch GetVariations for resolved ES ASINs (capacities/colors) & SearchItems alternatives for out-of-stock ASINs
  useEffect(() => {
    if (region !== "ES" || !bundle || !bundle.live || variant === "compact") return;

    let cancelled = false;
    const asinsToFetchVariations: string[] = [];
    const oosQueriesToSearch: string[] = [];

    for (const p of products.slice(0, 4)) {
      let item: AmazonLiveItem | null = null;
      if (isValidAsin(p.asin)) {
        item = bundle.items[p.asin.trim().toUpperCase()] || null;
      } else if (p.queryES && bundle.searches[p.queryES.trim()]?.length) {
        const list = bundle.searches[p.queryES.trim()];
        item = list.find((it) => it.in_stock && !it.is_out_of_stock) || list[0] || null;
      }

      if (item?.asin && !variationsByAsin[item.asin] && !asinsToFetchVariations.includes(item.asin)) {
        asinsToFetchVariations.push(item.asin);
      }

      if (
        item?.is_out_of_stock &&
        p.queryES &&
        !bundle.searches[p.queryES.trim()]?.length &&
        !oosFallbackSearches[p.queryES.trim()]
      ) {
        oosQueriesToSearch.push(p.queryES.trim());
      }
    }

    if (asinsToFetchVariations.length > 0) {
      Promise.all(
        asinsToFetchVariations.slice(0, 3).map((asin) =>
          fetchAmazonVariations(asin, "ES", AMAZON_TAG_ES)
        )
      ).then((results) => {
        if (cancelled) return;
        const next: Record<string, AmazonVariation[]> = {};
        for (const r of results) {
          if (r.asin) {
            next[r.asin] = r.variations || [];
          }
        }
        if (Object.keys(next).length > 0) {
          setVariationsByAsin((prev) => ({ ...prev, ...next }));
        }
      });
    }

    if (oosQueriesToSearch.length > 0) {
      fetchAmazonBundle({
        searchQueries: oosQueriesToSearch.slice(0, 4),
        country: "ES",
        partnerTag: AMAZON_TAG_ES,
      }).then((res) => {
        if (cancelled || !res.ok) return;
        setOosFallbackSearches((prev) => ({ ...prev, ...res.searches }));
      });
    }

    return () => {
      cancelled = true;
    };
  }, [region, bundle, variant, products, variationsByAsin, oosFallbackSearches]);

  if (!products || products.length === 0) return null;

  const isESLive = region === "ES" && Boolean(bundle?.live);

  const resolvedCards: ResolvedCardState[] = products.map((p, idx) => {
    const fallbackUrl = buildAmazonSearchUrl(p.queryES, p.queryUS, region);

    if (!isESLive || !bundle) {
      return {
        product: p,
        liveItem: null,
        alternatives: [],
        variations: [],
        activeVariation: null,
        photoUrl: p.image || null,
        url: fallbackUrl,
        isLivePrice: false,
        priceDisplay: null,
        listPriceDisplay: null,
        savingsPercentage: null,
        inStock: false,
        isOutOfStock: false,
        fetchedAt: null,
      };
    }

    const cleanAsin = isValidAsin(p.asin) ? p.asin.trim().toUpperCase() : "";
    const queryKey = p.queryES.trim();
    const searchHits = bundle.searches[queryKey] || oosFallbackSearches[queryKey] || [];

    let liveItem: AmazonLiveItem | null = null;
    if (cleanAsin && bundle.items[cleanAsin]) {
      liveItem = bundle.items[cleanAsin];
    } else if (searchHits.length > 0) {
      liveItem =
        searchHits.find((it) => it.in_stock && !it.is_out_of_stock && it.price_display) ||
        searchHits.find((it) => it.in_stock && !it.is_out_of_stock) ||
        searchHits[0] ||
        null;
    }

    const variations =
      liveItem?.asin && variationsByAsin[liveItem.asin]
        ? variationsByAsin[liveItem.asin]
        : [];
    const selectedVarAsin = selectedVariationByIdx[idx];
    const activeVariation =
      selectedVarAsin && variations.length > 1
        ? variations.find((v) => v.asin === selectedVarAsin) || null
        : null;

    const currentAsin = activeVariation?.asin || liveItem?.asin || cleanAsin;
    const alternatives = searchHits
      .filter(
        (it) =>
          it.asin !== currentAsin &&
          it.in_stock &&
          !it.is_out_of_stock
      )
      .slice(0, 2);

    const priceDisplay =
      activeVariation?.price_display ?? liveItem?.price_display ?? null;
    const listPriceDisplayRaw =
      activeVariation?.list_price_display ?? liveItem?.list_price_display ?? null;
    const listPriceDisplay =
      listPriceDisplayRaw && listPriceDisplayRaw !== priceDisplay
        ? listPriceDisplayRaw
        : null;
    const savingsRaw =
      activeVariation?.savings_percentage ?? liveItem?.savings_percentage ?? null;
    const savingsPercentage =
      savingsRaw !== null && savingsRaw > 0 ? savingsRaw : null;

    const isOutOfStock = Boolean(
      activeVariation ? activeVariation.is_out_of_stock : liveItem?.is_out_of_stock
    );
    const inStock = Boolean(
      !isOutOfStock &&
        (activeVariation ? activeVariation.in_stock : liveItem?.in_stock)
    );

    const photoUrl =
      activeVariation?.image_url ||
      liveItem?.image_large_url ||
      liveItem?.image_medium_url ||
      p.image ||
      null;

    const rawUrl =
      activeVariation?.detail_page_url || liveItem?.detail_page_url || null;
    const url = ensurePartnerTag(rawUrl, "ES") || fallbackUrl;

    return {
      product: p,
      liveItem,
      alternatives,
      variations,
      activeVariation,
      photoUrl,
      url,
      isLivePrice: Boolean(priceDisplay),
      priceDisplay,
      listPriceDisplay,
      savingsPercentage,
      inStock,
      isOutOfStock,
      fetchedAt: liveItem?.fetched_at || null,
    };
  });

  const latestFetchedAt = resolvedCards.find((c) => c.fetchedAt)?.fetchedAt || null;
  const formattedFetchedAt = isESLive ? formatFetchedAtES(latestFetchedAt) : null;
  const hasAnyLivePrice = isESLive && resolvedCards.some((c) => c.isLivePrice);

  const canToggleTable =
    products.length >= 2 &&
    (variant === "verdict" ||
      variant === "vs" ||
      variant === "showcase" ||
      variant === "full");

  const RegionSwitcher = ({ compact = false }: { compact?: boolean }) => (
    <div
      className={`inline-flex items-center gap-1 rounded-full bg-[#f3ece1] ${
        compact ? "p-0.5 text-[11px]" : "p-1 text-xs"
      } font-semibold`}
    >
      <button
        type="button"
        onClick={() => setRegion("ES")}
        className={`${
          compact ? "px-2.5 py-0.5" : "px-3 py-1"
        } rounded-full transition-colors cursor-pointer ${
          region === "ES" ? "bg-[#c84b21] text-white" : "text-stone-700 hover:text-stone-900"
        }`}
      >
        🇪🇸 Amazon.es
      </button>
      <button
        type="button"
        onClick={() => setRegion("US")}
        className={`${
          compact ? "px-2.5 py-0.5" : "px-3 py-1"
        } rounded-full transition-colors cursor-pointer ${
          region === "US" ? "bg-[#c84b21] text-white" : "text-stone-700 hover:text-stone-900"
        }`}
      >
        🌎 Amazon.com
      </button>
    </div>
  );

  // Compact variant (used at top of informational articles)
  if (variant === "compact") {
    return (
      <section
        aria-label="Equipamiento recomendado en Amazon"
        className="my-6 rounded-2xl border border-[#e7dfd3] bg-gradient-to-r from-[#faf6f0] to-white p-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#2f6b4f]">
            {heading}
          </p>
          <RegionSwitcher compact />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {resolvedCards.slice(0, 2).map((card, idx) => (
            <div
              key={`${card.product.name}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#e7dfd3] bg-white p-3"
            >
              <ProductPhotoFrame src={card.photoUrl} alt={card.product.name} compact />
              <div className="min-w-0 flex-1">
                {card.product.badge && (
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wide text-[#2f6b4f]">
                    {card.product.badge}
                  </span>
                )}
                <p className="text-xs sm:text-sm font-extrabold text-stone-900 line-clamp-2">
                  {card.product.name}
                </p>
                {card.isLivePrice && card.priceDisplay ? (
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-black text-stone-900">
                      {card.priceDisplay}
                    </span>
                    {card.listPriceDisplay && (
                      <span className="text-[11px] text-stone-400 line-through">
                        {card.listPriceDisplay}
                      </span>
                    )}
                    {card.savingsPercentage && (
                      <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                        -{card.savingsPercentage}%
                      </span>
                    )}
                  </div>
                ) : card.product.idealFor ? (
                  <p className="text-[11px] text-stone-600 truncate mt-0.5">
                    {card.product.idealFor}
                  </p>
                ) : null}
                {card.isOutOfStock && (
                  <p className="mt-1 text-[11px] font-bold text-amber-800">
                    ⚠ Temporalmente sin stock
                  </p>
                )}
              </div>
              <a
                href={card.url}
                target="_blank"
                rel="nofollow sponsored noopener noreferrer"
                className="shrink-0 rounded-lg bg-[#c84b21] hover:bg-[#9a3412] px-3 py-2 text-xs font-bold text-white transition-colors"
              >
                Ver ↗
              </a>
            </div>
          ))}
        </div>
        {hasAnyLivePrice && formattedFetchedAt && (
          <p className="mt-2.5 text-[10px] text-stone-500">
            Precios en Amazon.es consultados el {formattedFetchedAt}. Sujetos a disponibilidad y cambios en Amazon.
          </p>
        )}
      </section>
    );
  }

  const gridColsClass =
    variant === "showcase" && resolvedCards.length >= 3
      ? "grid-cols-1 md:grid-cols-3"
      : variant === "verdict" && resolvedCards.length === 1
        ? "grid-cols-1"
        : "grid-cols-1 md:grid-cols-2";

  const eyebrowLabel =
    variant === "showcase"
      ? "Top Selección con Precios en Directo"
      : variant === "vs"
        ? "Cara a Cara en Amazon"
        : variant === "verdict"
          ? "Veredicto Técnico Verificado"
          : "Selección Técnica Verificada";

  return (
    <section
      aria-label="Recomendaciones en Amazon"
      className="my-8 rounded-2xl border border-[#e7dfd3] bg-gradient-to-b from-white to-[#faf6f0] p-5 sm:p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-3 border-b border-[#e7dfd3]">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#2f6b4f]">
            {eyebrowLabel}
          </p>
          <h2 className="text-lg sm:text-xl font-extrabold text-stone-900 mt-0.5">
            {heading}
          </h2>
          {subheading && (
            <p className="text-xs sm:text-sm text-stone-600 mt-1">{subheading}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canToggleTable && (
            <div
              role="group"
              aria-label="Cambiar vista"
              className="inline-flex items-center gap-1 rounded-full bg-[#f3ece1] p-1 text-xs font-semibold"
            >
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                  viewMode === "cards"
                    ? "bg-[#1c1917] text-white"
                    : "text-stone-700 hover:text-stone-900"
                }`}
              >
                Tarjetas
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                  viewMode === "table"
                    ? "bg-[#1c1917] text-white"
                    : "text-stone-700 hover:text-stone-900"
                }`}
              >
                Tabla Comparativa
              </button>
            </div>
          )}
          <RegionSwitcher />
        </div>
      </div>

      {viewMode === "table" && canToggleTable ? (
        <div className="overflow-x-auto rounded-xl border border-[#e7dfd3] bg-white">
          <table className="w-full min-w-[640px] text-left text-sm border-collapse">
            <thead>
              <tr className="bg-[#f3ece1] text-stone-900 text-xs uppercase tracking-wide">
                <th className="px-4 py-3 font-extrabold border-b border-[#e7dfd3]">Modelo</th>
                <th className="px-4 py-3 font-extrabold border-b border-[#e7dfd3]">
                  Ideal para & Claves
                </th>
                <th className="px-4 py-3 font-extrabold border-b border-[#e7dfd3]">
                  {region === "ES" ? "Precio Amazon.es" : "Disponibilidad"}
                </th>
                <th className="px-4 py-3 font-extrabold border-b border-[#e7dfd3] text-right">
                  Oferta
                </th>
              </tr>
            </thead>
            <tbody>
              {resolvedCards.map((card, idx) => (
                <tr
                  key={`row-${card.product.name}-${idx}`}
                  className="border-b border-[#f0e9de] last:border-0 hover:bg-[#faf6f0]/60 align-top"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <ProductPhotoFrame
                        src={card.photoUrl}
                        alt={card.product.name}
                        compact
                      />
                      <div className="min-w-0">
                        {card.product.badge && (
                          <span className="inline-block mb-1 rounded-full bg-[#e6f2ec] px-2 py-0.5 text-[10px] font-bold text-[#2f6b4f]">
                            {card.product.badge}
                          </span>
                        )}
                        <p className="font-extrabold text-stone-900 text-xs sm:text-sm leading-snug">
                          {card.product.name}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-stone-700">
                    {card.product.idealFor && (
                      <p className="font-semibold text-stone-900 mb-1">
                        {card.product.idealFor}
                      </p>
                    )}
                    {card.product.specs && Object.keys(card.product.specs).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {Object.entries(card.product.specs)
                          .slice(0, 4)
                          .map(([k, v]) => (
                            <span
                              key={k}
                              className="rounded-md bg-[#faf6f0] border border-[#efe7dc] px-2 py-0.5 text-[11px]"
                            >
                              <strong className="text-stone-600">{k}:</strong>{" "}
                              <span className="font-bold text-stone-900">{v}</span>
                            </span>
                          ))}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {card.isOutOfStock ? (
                      <span className="inline-block rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-bold text-amber-900">
                        ⚠ Temporalmente sin stock
                      </span>
                    ) : card.isLivePrice && card.priceDisplay ? (
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-base font-black text-stone-900">
                            {card.priceDisplay}
                          </span>
                          {card.savingsPercentage && (
                            <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                              -{card.savingsPercentage}%
                            </span>
                          )}
                        </div>
                        {card.listPriceDisplay && (
                          <p className="text-xs text-stone-400 line-through">
                            {card.listPriceDisplay}
                          </p>
                        )}
                        {card.inStock && (
                          <p className="text-[11px] font-bold text-emerald-700 mt-0.5">
                            ✓ En stock
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs font-medium text-stone-500">
                        Consultar en {region === "ES" ? "Amazon.es" : "Amazon.com"}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    <a
                      href={card.url}
                      target="_blank"
                      rel="nofollow sponsored noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-[#c84b21] hover:bg-[#9a3412] px-3.5 py-2 text-xs font-bold text-white transition-colors"
                    >
                      <span>Ver en Amazon</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={`grid ${gridColsClass} gap-4`}>
          {resolvedCards.map((card, idx) => {
            const p = card.product;
            const currentVarAsin =
              card.activeVariation?.asin || card.liveItem?.asin || "";

            return (
              <div
                key={`${p.name}-${idx}`}
                className="flex flex-col justify-between rounded-xl border border-[#e7dfd3] bg-white p-4 card-lift"
              >
                <div>
                  <ProductPhotoFrame src={card.photoUrl} alt={p.name} />

                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    {p.badge && (
                      <span className="inline-block rounded-full bg-[#e6f2ec] px-2.5 py-0.5 text-[11px] font-bold text-[#2f6b4f]">
                        {p.badge}
                      </span>
                    )}
                    {card.isLivePrice && card.savingsPercentage && (
                      <span className="inline-block rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
                        -{card.savingsPercentage}%
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-extrabold text-stone-900 leading-snug">
                    {p.name}
                  </h3>

                  {/* Live ES Pricing & Stock Block (NEVER shown for US or live=false) */}
                  {region === "ES" && (card.isLivePrice || card.isOutOfStock) && (
                    <div className="mt-2.5">
                      {card.isOutOfStock ? (
                        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                          <p className="font-extrabold">⚠ Temporalmente sin stock</p>
                          {card.alternatives.length > 0 && (
                            <div className="mt-2 space-y-1.5 border-t border-amber-200 pt-2">
                              <p className="text-[11px] font-bold text-amber-950">
                                Alternativas disponibles ahora en Amazon.es:
                              </p>
                              {card.alternatives.map((alt) => {
                                const altUrl =
                                  ensurePartnerTag(alt.detail_page_url, "ES") ||
                                  buildAmazonSearchUrl(p.queryES, p.queryUS, "ES");
                                return (
                                  <a
                                    key={alt.asin}
                                    href={altUrl}
                                    target="_blank"
                                    rel="nofollow sponsored noopener noreferrer"
                                    className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 border border-amber-200 hover:border-[#c84b21] transition-colors"
                                  >
                                    <span className="truncate font-semibold text-stone-800 text-[11px]">
                                      {alt.title || alt.asin}
                                    </span>
                                    <span className="shrink-0 font-black text-emerald-700 text-[11px]">
                                      {alt.price_display || "Ver ↗"}
                                    </span>
                                  </a>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ) : card.priceDisplay ? (
                        <div className="flex flex-wrap items-baseline gap-2 rounded-xl bg-[#faf6f0] border border-[#efe7dc] px-3 py-2">
                          <span className="text-xl font-black text-stone-900">
                            {card.priceDisplay}
                          </span>
                          {card.listPriceDisplay && (
                            <span className="text-xs font-medium text-stone-400 line-through">
                              {card.listPriceDisplay}
                            </span>
                          )}
                          {card.inStock && (
                            <span className="ml-auto text-xs font-bold text-emerald-700">
                              ✓ En stock
                            </span>
                          )}
                        </div>
                      ) : null}
                    </div>
                  )}

                  {/* Interactive Variations Selector (GetVariations) when variations.length > 1 */}
                  {region === "ES" && card.variations.length > 1 && (
                    <div className="mt-3">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-stone-500 mb-1.5">
                        Elige capacidad / versión:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {card.variations.slice(0, 6).map((v) => {
                          const selected = v.asin === currentVarAsin;
                          return (
                            <button
                              key={v.asin}
                              type="button"
                              onClick={() =>
                                setSelectedVariationByIdx((prev) => ({
                                  ...prev,
                                  [idx]: v.asin,
                                }))
                              }
                              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                                selected
                                  ? "border-[#c84b21] bg-[#fff3ee] text-[#9a3412]"
                                  : "border-[#e7dfd3] bg-white text-stone-700 hover:border-stone-400"
                              }`}
                            >
                              <span>{v.label}</span>
                              {v.price_display && (
                                <span className="ml-1 text-stone-500 font-semibold">
                                  · {v.price_display}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {p.idealFor && (
                    <p className="mt-2.5 text-xs font-medium text-stone-600">
                      <strong className="text-stone-800">Ideal para:</strong> {p.idealFor}
                    </p>
                  )}
                  {p.summary && (
                    <p className="mt-1.5 text-sm text-stone-700 leading-relaxed">{p.summary}</p>
                  )}

                  {p.specs && Object.keys(p.specs).length > 0 && (
                    <dl className="mt-3 grid grid-cols-2 gap-1.5 rounded-lg bg-[#faf6f0] p-2.5 text-xs">
                      {Object.entries(p.specs).map(([k, v]) => (
                        <div key={k}>
                          <dt className="text-stone-500 font-medium">{k}</dt>
                          <dd className="text-stone-900 font-bold">{v}</dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  {((p.pros && p.pros.length > 0) || (p.cons && p.cons.length > 0)) && (
                    <div className="mt-3 space-y-1 text-xs">
                      {p.pros?.slice(0, 2).map((pro) => (
                        <p key={pro} className="text-[#2f6b4f]">
                          ✓ {pro}
                        </p>
                      ))}
                      {p.cons?.slice(0, 1).map((con) => (
                        <p key={con} className="text-stone-500">
                          • A tener en cuenta: {con}
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                <a
                  href={card.url}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[#c84b21] hover:bg-[#9a3412] px-4 py-2.5 text-sm font-bold text-white transition-colors"
                >
                  <span>
                    {p.ctaLabel ||
                      `Ver precio en ${region === "ES" ? "Amazon España" : "Amazon USA"}`}
                  </span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 space-y-1 text-[11px] text-stone-500 leading-relaxed">
        {hasAnyLivePrice && formattedFetchedAt && (
          <p className="font-medium text-stone-600">
            Precios y disponibilidad de Amazon.es actualizados el {formattedFetchedAt}. El precio final puede variar en el momento de la compra en Amazon.
          </p>
        )}
        <p>
          Como Afiliado de Amazon, FrituraSaludable.com obtiene ingresos por las compras adscritas que cumplen los requisitos aplicables, sin coste adicional para ti.
        </p>
      </div>
    </section>
  );
}
