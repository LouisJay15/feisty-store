import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { productInputSchema } from "@/lib/domain/admin-schemas";
import { findVariant, priceSummary } from "@/lib/domain/product";
import { settingsSchema } from "@/lib/domain/settings";
import { accentText, contrastRatio, PAPER } from "@/lib/theme";
import { FEISTY_COLOURS, GIFT_COLOURS } from "./catalog";
import { brandedSettings, feistyCatalog, feistySettings, isUnbranded } from "./seed";
import { FEISTY_PINK, FEISTY_SETTINGS } from "./settings";

const catalog = feistyCatalog(new Date("2026-11-30T12:00:00Z"));
const publicDir = path.join(process.cwd(), "public");
const bySlug = (slug: string) => catalog.products.find((product) => product.slug === slug)!;

describe("Feisty™ catalog", () => {
  it("has the three kits at the live store's prices", () => {
    const kits = catalog.products.map((product) => {
      const price = priceSummary(product);
      return [product.slug, product.name, price.min, price.max, price.compareAt];
    });
    expect(kits).toEqual([
      // The live R550 "was" price is lower than the price, so it is dropped.
      ["feisty-edition", "Feisty™ Edition", 699, 699, null],
      ["feisty-cam-edition", "Feisty™ Cam Edition", 1299, 1299, 1650],
      ["feisty-boujee-edition", "Feisty™ Boujee Edition", 1999, 1999, 2499],
    ]);
  });

  it("keeps ™ out of the URL handles and spells Boujee one way", () => {
    for (const product of catalog.products) expect(product.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    const text = JSON.stringify(catalog);
    expect(text).not.toMatch(/boojee/i);
  });

  it("keeps the live variants: colour × gift colours, and gift colours alone for Cam", () => {
    expect(bySlug("feisty-edition").variants).toHaveLength(FEISTY_COLOURS.length * GIFT_COLOURS.length);
    expect(bySlug("feisty-boujee-edition").variants).toHaveLength(18);
    expect(bySlug("feisty-cam-edition").variants).toHaveLength(3);
    expect(bySlug("feisty-cam-edition").options.map((option) => option.name)).toEqual(["Gift colours"]);

    const boujee = bySlug("feisty-boujee-edition");
    const pink = findVariant(boujee, ["Pink", "Colour + Black"]);
    expect(pink?.sku).toBe("feistyb-pink-3");
    expect(boujee.images.find((image) => image.id === pink?.imageId)?.url).toBe("/feisty/keychains/feisty-pink.jpg");
  });

  it("passes the same validation as a product saved from the dashboard", () => {
    for (const product of catalog.products) {
      const result = productInputSchema.safeParse({ ...product, expectedUpdatedAt: null });
      expect(result.success, `${product.slug}: ${result.success ? "" : result.error.issues[0]?.message}`).toBe(true);
    }
  });

  it("uses fixed Postgres UUIDs and unique SKUs and variant ids", () => {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    for (const item of [...catalog.products, ...catalog.categories]) expect(item.id).toMatch(uuid);
    expect(feistyCatalog().products.map((product) => product.id)).toEqual(catalog.products.map((product) => product.id));
    const skus = catalog.products.flatMap((product) => product.variants.map((variant) => variant.sku));
    expect(new Set(skus).size).toBe(skus.length);
    const variantIds = catalog.products.flatMap((product) => product.variants.map((variant) => variant.id));
    expect(new Set(variantIds).size).toBe(variantIds.length);
  });

  it("is real stock, not demo content that one click would remove", () => {
    for (const item of [...catalog.products, ...catalog.categories]) expect(item.isDemo).toBe(false);
  });

  it("says the kits are for adults, and which ones hold pepper spray and a taser", () => {
    for (const product of catalog.products) {
      expect(product.description).toMatch(/18 and over/);
      // A heading block, then a block of "- " lines, which the shop renders as a list.
      expect(product.description).toMatch(/### What's in the kit\n\n- /);
    }
    expect(bySlug("feisty-cam-edition").description).toMatch(/pepper spray .* taser/i);
    expect(bySlug("feisty-boujee-edition").description).toMatch(/pepper spray .* taser/i);
    expect(bySlug("feisty-edition").description).not.toMatch(/pepper spray|taser/i);
  });

  it("points every product and category at a photo that exists", () => {
    const urls = [
      ...catalog.products.flatMap((product) => product.images.map((image) => image.url)),
      ...catalog.categories.map((category) => category.imageUrl),
    ].filter((url): url is string => Boolean(url));
    for (const url of urls) expect(existsSync(path.join(publicDir, url)), url).toBe(true);
  });

  it("lists the kits cheapest first wherever featured products are shown", () => {
    const newestFirst = [...catalog.products].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    expect(newestFirst.map((product) => product.slug)).toEqual(catalog.products.map((product) => product.slug));
  });
});

describe("Feisty™ settings", () => {
  it("are complete and valid as written, with nothing reset to a default", () => {
    const parsed = settingsSchema.safeParse(FEISTY_SETTINGS);
    expect(parsed.success, parsed.success ? "" : parsed.error.issues[0]?.message).toBe(true);
    const settings = feistySettings();
    expect(settings.store).toMatchObject({ name: "Feisty™", currency: "ZAR", language: "en" });
    expect(settings.theme).toEqual({ accent: FEISTY_PINK, fontPairing: "editorial", corners: "soft" });
    // Stored as digits only, the way wa.me links need it.
    expect(settings.contact.whatsapp).toBe("27837406232");
    expect(settings.checkout).toMatchObject({ payfast: true, whatsapp: true, cashOnDelivery: false, bankTransfer: false });
  });

  it("point the homepage at photos that exist", () => {
    const settings = feistySettings();
    const urls = [
      settings.homepage.hero.imageUrl,
      ...settings.homepage.sections.flatMap((section) => (section.type === "banner" ? [section.imageUrl] : [])),
    ].filter(Boolean);
    for (const url of urls) expect(existsSync(path.join(publicDir, url)), url).toBe(true);
  });

  it("only replace a store that is still Halden's or unnamed, and keep its shop address and logo", () => {
    expect(isUnbranded(null)).toBe(true);
    const halden = settingsSchema.parse({ store: { name: "Halden", siteUrl: "https://shop.example.com", logoUrl: "/logo.png" } });
    expect(isUnbranded(halden)).toBe(true);
    expect(isUnbranded(settingsSchema.parse({ store: { name: "Feisty™" } }))).toBe(false);

    const branded = brandedSettings(halden);
    expect(branded.store).toMatchObject({ name: "Feisty™", siteUrl: "https://shop.example.com", logoUrl: "/logo.png" });
  });
});

describe("Feisty™ colours on the dark purple pages", () => {
  it("keep sale prices and links readable", () => {
    // Feisty Pink reads well on the purple page, so it stays pink.
    expect(accentText(FEISTY_PINK)).toBe(FEISTY_PINK);
    expect(contrastRatio(FEISTY_PINK, PAPER)).toBeGreaterThanOrEqual(4.5);
    // A dark accent would vanish there, so its text turns white instead.
    for (const dark of ["#0F4C5C", "#161614", "#6A2C5E"]) expect(accentText(dark)).toBe("#ffffff");
  });
});
