import type { SettingsInput } from "@/lib/domain/settings";

/**
 * Feisty™'s store settings: what `npm run db:seed:feisty` writes, and what a
 * brand-new store shows before anything is saved.
 *
 * Sources: the live store at winonathompson.com (crawled 27 Nov 2026) and the
 * prototype's Feisty pages. Nothing here is invented — where a fact is not
 * confirmed yet (bank details, the courier fee, the physical address), the
 * setting is left empty or off, and docs/feisty.md lists it for Louis.
 */

/** The prototype's Feisty Pink, also the first accent preset in the dashboard. */
export const FEISTY_PINK = "#FF5FA8";

export const FEISTY_STORE_NAME = "Feisty™";

/** The live Shipping policy, unchanged except "www.winonathompson.com" → "this website". */
const SHIPPING_POLICY = `This Shipping Policy applies to all purchases made through this website.

### 1. Delivery coverage and destinations
We deliver exclusively to physical addresses within the Republic of South Africa.
We do not deliver to P.O. Boxes or post office collection points due to the nature of our products and age-verification requirements.

### 2. Dispatch timelines and order processing
Dispatch Window: Unless otherwise agreed, we will dispatch your order within 10 (ten) Business Days of cleared payment, and in any event within 30 (thirty) days in accordance with section 46 of the Electronic Communications and Transactions Act (ECTA).
Delivery Estimates: Delivery transit times quoted by our courier during checkout are estimates. Business Days are Monday to Friday (08h00 to 17h00), excluding weekends and public holidays.

### 3. Dangerous goods and specialised courier requirements
Certain items sold on our store (such as pepper spray canisters, electroshock/stun devices, and lithium batteries) are classified as dangerous goods for transport purposes.
We are required by law to use specific licensed couriers and transport methods for these items.
As a result, certain standard delivery options—such as air freight, express postal services, or automated collection lockers—may not be available at checkout for orders containing dangerous goods.

### 4. Age verification and delivery handover
To ensure safety and legal compliance regarding age-restricted items:
Adult Signature Required: Products will only be handed over to the purchaser or another adult aged 18 (eighteen) years or older at the delivery address who presents valid photo identification.
No Unattended Deliveries: Products will not be left unattended, placed in drop-boxes, or handed to a minor under any circumstances.
Failed Delivery Fees: If delivery fails because no adult aged 18 or older is available to present valid identification, you may be charged for the cost of re-delivery.

### 5. Delivery rates and inspection
Shipping Charges: Delivery charges are calculated and displayed separately during checkout before you confirm and pay for your order.
Inspection on Arrival: You must inspect all Products upon delivery. Please notify us in writing at info@winonathompson.com within 48 (forty-eight) hours of delivery if there is any visible outer damage, shortfall, or incorrect item supplied so that we can resolve the issue promptly.`;

export const FEISTY_SETTINGS: SettingsInput = {
  store: {
    name: FEISTY_STORE_NAME,
    tagline: "Personal safety kits for women",
    description:
      "Feisty™ personal safety kits for women: the essentials for your keys, your bag and your car. Created by Winona Thompson.",
    logoUrl: "",
    language: "en",
    currency: "ZAR",
    siteUrl: "",
  },
  contact: {
    // info@ answers Feisty™ (build brief, decision 9).
    email: "info@winonathompson.com",
    // The Feisty™ line from the live WhatsApp widget ("FEISTY™ Products", Support).
    phone: "+27 83 740 6232",
    whatsapp: "+27 83 740 6232",
    // Two versions of the address are live (Terms vs Contact information):
    // left empty until Winona confirms one.
    address: "",
    hours: "",
  },
  social: {},
  checkout: {
    // Payfast (card / instant EFT) shows at checkout as soon as its keys are
    // set on the server (docs/feisty.md). Bank transfer stays off until
    // Winona's bank details are in Settings → Checkout; pay on delivery does
    // not suit a courier that only hands over to an adult with ID.
    payfast: true,
    whatsapp: true,
    cashOnDelivery: false,
    bankTransfer: false,
    bankTransferInstructions: "",
    confirmationNote: "We'll be in touch to confirm your order and its delivery.",
  },
  shipping: {
    methods: [
      {
        id: "courier",
        name: "Courier in South Africa",
        description:
          "Licensed courier for dangerous goods. An adult (18+) signs with ID. Physical addresses only: no PO boxes or lockers.",
        // The courier fee is not known yet: set it in Settings → Delivery.
        price: 0,
        requiresAddress: true,
      },
    ],
    freeShippingThreshold: null,
    areas: "South Africa",
  },
  theme: {
    accent: FEISTY_PINK,
    // Cormorant Garamond headings (src/app/fonts.ts).
    fontPairing: "editorial",
    corners: "soft",
  },
  homepage: {
    announcement: {
      enabled: true,
      text: "Personal safety kits for women, created by a woman. Delivered across South Africa.",
      href: "/shop",
    },
    hero: {
      enabled: true,
      eyebrow: "Personal safety kits for women",
      heading: "Confidence you can carry.",
      text: "Three ready-to-go kits with practical safety essentials for your keys, your bag and your car. For walking to your car, travelling for work or studying late.",
      imageUrl: "/feisty/kits/kit-boujee.jpg",
      primaryLabel: "Choose your kit",
      primaryHref: "/shop",
      secondaryLabel: "",
      secondaryHref: "",
    },
    sections: [
      {
        id: "kits",
        type: "products",
        enabled: true,
        title: "Choose your kit",
        source: "featured",
        collectionId: null,
        limit: 3,
      },
      {
        id: "alarm",
        type: "banner",
        enabled: true,
        eyebrow: "Included in every kit",
        heading: "Your 130dB alarm, in four moves.",
        text: "No training and no strength needed. Pull the pin, and a loud siren draws attention and deters danger. Push the pin back in to switch it off.",
        imageUrl: "/feisty/alarm-guide.jpg",
        linkLabel: "Choose your kit",
        linkHref: "/shop",
        align: "end",
      },
      { id: "highlights", type: "highlights", enabled: true },
      {
        id: "gift",
        type: "banner",
        enabled: true,
        eyebrow: "A gift",
        heading: "A gift that says “I’ve got you.”",
        text: "For a daughter heading off to study, a friend who travels for work, or for yourself.",
        imageUrl: "/feisty/keychains/feisty-pink.jpg",
        linkLabel: "Shop the kits",
        linkHref: "/shop",
        align: "start",
      },
    ],
  },
  policies: {
    about: "",
    shipping: SHIPPING_POLICY,
    returns: "",
    privacy: "",
  },
};
