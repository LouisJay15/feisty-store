import type { Category, Product, ProductImage, ProductOption, ProductVariant } from "@/lib/domain/types";

/**
 * ===========================================================================
 *  THE FEISTY™ CATALOG
 * ===========================================================================
 *
 *  Winona Thompson's three personal safety kits, migrated from the live
 *  Shopify store (winonathompson.com/products.json, saved 27 Nov 2026) and
 *  the prototype's kit pages (winona-website-prototype, branch `Code`,
 *  improved/build/build_feisty.py). Photos are the prototype's, in
 *  public/feisty/.
 *
 *  Decisions made while migrating (see docs/feisty.md):
 *    • Handles have no "™": feisty-edition, feisty-cam-edition,
 *      feisty-boujee-edition. The live Cam handle was "feisty™-cam-box".
 *    • "Boujee", not the live "Boojee".
 *    • The live Feisty Edition had a "was" price of R550, lower than its
 *      R699 price — dropped until Winona confirms the right one.
 *    • The live "Gifts Colours" option (Colour only / + White / + Black) is
 *      kept as "Gift colours". What each choice adds is still to be
 *      confirmed by Winona, so the copy does not explain it.
 *    • Stock is not tracked: the live store did not track it either.
 *
 *  These are the store's real products, not demo content: "Remove demo
 *  content" never touches them. Ids are fixed UUIDs, so loading the catalog
 *  again finds the same rows instead of duplicating them.
 */

export const feistyId = (kind: "c" | "b", n: number) =>
  `fe15e000-0000-4000-8000-${kind}${String(n).padStart(11, "0")}`;

export const FEISTY_CATEGORY_ID = feistyId("c", 1);

/** The six FEISTY™ colours, with the prototype's swatch colours and photos. */
export const FEISTY_COLOURS = [
  { label: "Teal", swatch: "#1E9A9A", photo: "feisty-teal.jpg" },
  { label: "Blue", swatch: "#2F6FDB", photo: "feisty-blue.jpg" },
  { label: "Pink", swatch: "#F06BAA", photo: "feisty-pink.jpg" },
  { label: "Black", swatch: "#17191A", photo: "feisty-black.jpg" },
  { label: "Red", swatch: "#D7263D", photo: "feisty-red.jpg" },
  { label: "Shocking Green", swatch: "#39D353", photo: "feisty-green.jpg" },
] as const;

/** The live store's "Gifts Colours" choices, in its order. */
export const GIFT_COLOURS = ["Colour only", "Colour + White", "Colour + Black"] as const;

const ADULTS_ONLY =
  "For buyers aged 18 and over. Delivered only in South Africa, by a licensed courier, to an adult (18+) who shows ID.";

type KitDef = {
  n: number;
  slug: string;
  name: string;
  items: string;
  tagline: string;
  blurb: string;
  price: number;
  compareAt: number | null;
  /** Live SKU stem: variants are `<stem>-<colour>-<gift #>`, or `<stem>-<gift #>`. */
  sku: string;
  photo: string;
  included: string;
  /** `null`: chosen from the six FEISTY™ colours. */
  fixedColour: { label: string; photo: string } | null;
  memorial?: string;
  restricted?: string;
  list: string[];
  tags: string[];
};

const KITS: KitDef[] = [
  {
    n: 1,
    slug: "feisty-edition",
    name: "Feisty™ Edition",
    items: "12+",
    tagline: "Everyday confidence, wherever you go",
    blurb: "The everyday essentials. A practical start to the Feisty range.",
    price: 699,
    compareAt: null,
    sku: "feistye",
    photo: "kit-feisty.jpg",
    included: "kit-feisty-included.jpg",
    fixedColour: null,
    list: [
      "Custom-made bag",
      "FEISTY™ keychain",
      "Safety alarm",
      "Pom-pom",
      "Lip balm holder",
      "Extra key chain",
      "2-in-1 seatbelt cutter and window breaker",
      "Touchless door opener and stylus",
      "Can opener",
      "Medicine holder",
      "Whistle",
      "Sanitiser bottle",
      "Plus freebies",
    ],
    tags: ["safety kit", "self-defence", "personal alarm", "keychain", "gift", "women"],
  },
  {
    n: 2,
    slug: "feisty-cam-edition",
    name: "Feisty™ Cam Edition",
    items: "17+",
    tagline: "Personal safety with a little Feisty flair",
    blurb: "More safety essentials, plus fun and practical extras.",
    price: 1299,
    compareAt: 1650,
    sku: "feistycam",
    photo: "kit-cam.jpg",
    included: "kit-cam-included.jpg",
    fixedColour: { label: "Purple", photo: "feisty-purple.jpg" },
    memorial: "In loving memory of Cameron Waldeck-Cooks, and the fight against GBV for all.",
    restricted: "Contains pepper spray (60ml) and a diamante self-defence taser.",
    list: [
      "Custom sleeve",
      "FEISTY™ keychain",
      "Plushie bunny",
      "Safety alarm",
      "Pom-pom",
      "Phone strap",
      "Lip balm holder",
      "Lip balm",
      "Bling key chain",
      "2-in-1 seatbelt cutter and window breaker",
      "Touchless door opener and stylus",
      "Can opener",
      "Medicine bottle",
      "Whistle",
      "Sanitiser bottle",
      "Hair accessory",
      "Macaroon pen",
      "Diamante self-defence taser",
      "Pepper spray (60ml)",
      "Plus freebies",
    ],
    tags: ["safety kit", "self-defence", "pepper spray", "taser", "personal alarm", "gift", "women", "gbv"],
  },
  {
    n: 3,
    slug: "feisty-boujee-edition",
    name: "Feisty™ Boujee Edition",
    items: "25+",
    tagline: "The ultimate Feisty collection",
    blurb: "For the woman who wants it all: the most safety products, with stylish extras.",
    price: 1999,
    compareAt: 2499,
    sku: "feistyb",
    photo: "kit-boujee.jpg",
    included: "kit-boujee-included.jpg",
    fixedColour: null,
    restricted: "Contains pepper spray (60ml) and a diamante self-defence taser.",
    list: [
      "Custom sleeve",
      "FEISTY™ keychain",
      "Plushie bunny",
      "Cherry bag chain",
      "Heart pom-pom",
      "Rechargeable alarm",
      "Bling phone strap",
      "Fidget",
      "Lip balm holder",
      "Lip balm",
      "2-in-1 seatbelt cutter",
      "Touchless door opener and stylus",
      "Can opener",
      "Blingy medicine holder",
      "Standard medicine holder",
      "Flat whistle",
      "Round whistle",
      "Hair accessories",
      "Handbag holder",
      "Glam item",
      "Sanitiser bottle",
      "Glam pen",
      "Macaroon pen",
      "Glam mirror and pouch",
      "Pepper spray (60ml)",
      "Diamante self-defence taser",
      "Plus extra glam items and freebies",
    ],
    tags: ["safety kit", "self-defence", "pepper spray", "taser", "personal alarm", "gift", "women", "premium"],
  },
];

const kitPhoto = (file: string) => `/feisty/kits/${file}`;
const keychainPhoto = (file: string) => `/feisty/keychains/${file}`;
const slugOf = (label: string) => label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function description(kit: KitDef): string {
  const parts = [kit.blurb];
  if (kit.memorial) parts.push(kit.memorial);
  // Heading and list are separate blocks: RichText only makes a list of a block that is all "- " lines.
  parts.push("### What's in the kit", kit.list.map((item) => `- ${item}`).join("\n"));
  parts.push(kit.restricted ? `${kit.restricted} ${ADULTS_ONLY}` : ADULTS_ONLY);
  return parts.join("\n\n");
}

function buildKit(kit: KitDef, stamp: string): Product {
  const colours = kit.fixedColour ? [] : FEISTY_COLOURS;

  const images: ProductImage[] = [
    { id: `${kit.slug}-kit`, url: kitPhoto(kit.photo), alt: `${kit.name} kit`, width: 820, height: 820 },
    {
      id: `${kit.slug}-included`,
      url: kitPhoto(kit.included),
      alt: `Everything included in the ${kit.name.replace("Feisty™ ", "")}`,
      width: 820,
      height: 820,
    },
    ...(kit.fixedColour
      ? [
          {
            id: `${kit.slug}-${slugOf(kit.fixedColour.label)}`,
            url: keychainPhoto(kit.fixedColour.photo),
            alt: `FEISTY™ keychain in ${kit.fixedColour.label.toLowerCase()}`,
            width: 560,
            height: 560,
          },
        ]
      : colours.map((colour) => ({
          id: `${kit.slug}-${slugOf(colour.label)}`,
          url: keychainPhoto(colour.photo),
          alt: `FEISTY™ keychain in ${colour.label.toLowerCase()}`,
          width: 560,
          height: 560,
        }))),
  ];

  const giftOption: ProductOption = {
    name: "Gift colours",
    values: GIFT_COLOURS.map((label) => ({ label, swatch: null })),
  };
  const options: ProductOption[] = kit.fixedColour
    ? [giftOption]
    : [{ name: "Colour", values: FEISTY_COLOURS.map(({ label, swatch }) => ({ label, swatch })) }, giftOption];

  const variant = (values: string[], sku: string, imageId: string | null): ProductVariant => ({
    id: `${kit.slug}--${values.map(slugOf).join("-")}`,
    optionValues: values,
    price: kit.price,
    compareAtPrice: kit.compareAt,
    sku,
    stock: 0,
    available: true,
    imageId,
  });

  const variants: ProductVariant[] = kit.fixedColour
    ? GIFT_COLOURS.map((gift, index) => variant([gift], `${kit.sku}-${index + 1}`, null))
    : FEISTY_COLOURS.flatMap((colour) =>
        GIFT_COLOURS.map((gift, index) =>
          variant(
            [colour.label, gift],
            `${kit.sku}-${slugOf(colour.label)}-${index + 1}`,
            `${kit.slug}-${slugOf(colour.label)}`,
          ),
        ),
      );

  const specs = [
    { label: "Items", value: `${kit.items} items` },
    {
      label: "Colour",
      value: kit.fixedColour ? kit.fixedColour.label : FEISTY_COLOURS.map((colour) => colour.label).join(", "),
    },
    ...(kit.restricted ? [{ label: "Age-restricted items", value: "Pepper spray (60ml) and a diamante self-defence taser" }] : []),
    { label: "Who can buy", value: "Adults aged 18 and over" },
    { label: "Delivery", value: "South Africa only, by licensed courier; an adult (18+) signs with ID" },
  ];

  return {
    id: feistyId("b", kit.n),
    slug: kit.slug,
    name: kit.name,
    summary: `${kit.items} items · ${kit.tagline}`,
    description: description(kit),
    status: "active",
    categoryId: FEISTY_CATEGORY_ID,
    collectionIds: [],
    tags: kit.tags,
    images,
    options,
    variants,
    trackInventory: false,
    specs,
    featured: true,
    seoTitle: `${kit.name} | Feisty™`,
    seoDescription: `${kit.name}: ${kit.items} personal safety items. ${kit.blurb}`,
    isDemo: false,
    createdAt: stamp,
    updatedAt: stamp,
  };
}

/** The one category: every kit sits in it. */
export function feistyCategories(now = new Date()): Category[] {
  const stamp = now.toISOString();
  return [
    {
      id: FEISTY_CATEGORY_ID,
      slug: "safety-kits",
      name: "Safety kits",
      description:
        "Three ready-to-go kits with practical safety essentials for your keys, your bag and your car.",
      imageUrl: kitPhoto("kit-feisty.jpg"),
      sortOrder: 0,
      visible: true,
      isDemo: false,
      createdAt: stamp,
      updatedAt: stamp,
    },
  ];
}

/**
 * The three kits, cheapest first. Every kit is featured, and featured lists
 * show the newest first, so each kit is dated a minute before the one above
 * it: the shop then lists Feisty Edition, Cam, Boujee, as the prototype does.
 */
export function feistyProducts(now = new Date()): Product[] {
  return KITS.map((kit, index) => buildKit(kit, new Date(now.getTime() - index * 60_000).toISOString()));
}

export function feistyCatalog(now = new Date()) {
  return { categories: feistyCategories(now), collections: [], products: feistyProducts(now) };
}
