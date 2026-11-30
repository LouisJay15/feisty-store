# Metafields and metaobjects for the Feisty sections (brief, section 9, F13)

Create these in the admin: Settings → Custom data. Content then lives in Shopify, not in code.
Every value comes from Winona or from the prototype's approved copy; nothing new is invented.

## Product metafields (namespace `custom`)

| Key | Type | Used by | Example (from the prototype) |
|---|---|---|---|
| `items_count` | Single line text | Kit cards, compare table header | `12+`, `17+`, `25+` |
| `tagline` | Single line text | Kit cards | "The everyday essentials. A practical start to the Feisty range." |
| `kit_items` | List of single line text | *Feisty kit items* ("13 things, one kit.") | Custom-made bag; FEISTY™ keychain; Safety alarm; … (see `improved/build/build_feisty.py`, `KITS[...]['list']`) |
| `included_image` | File (image) | Gallery (add it to the product's media in Fabric) | `kit-feisty-included.jpg` |
| `memorial` | Single line text | *Feisty kit items* on the Cam Edition | "In loving memory of Cameron Waldeck-Cooks, and the fight against GBV for all." |
| `colour_note` | Single line text | Kit cards (kits without a colour choice) | "Comes in purple, the GBV awareness colour." |

## Metaobjects

### `safety_tip` (Safety tips: home shows 4, the Safety tips page shows 10)

| Field | Type |
|---|---|
| `title` | Single line text |
| `body` | Multi-line text |

Order the entries in the admin; the section shows them in that order. The ten tips are in
`improved/build/build_feisty.py` (`TIPS`). Until the metaobjects exist, the section's own blocks are used.

### `kit_compare_row` (What's inside table)

| Field | Type | Values |
|---|---|---|
| `label` | Single line text | "Pepper spray (60ml)" |
| `group` | Single line text | "Safety tools" or "Everyday extras" (a heading row appears when it changes) |
| `kit_1`, `kit_2`, `kit_3` | Single line text | `y` (included), `n` (not included) or a short text ("Rechargeable alarm") |

The rows are in `improved/build/build_feisty.py` (`ROWS`). Until the metaobjects exist, the section's
blocks (pre-filled with the same rows) are used. The grouping is by type until Winona confirms which
item sits in which of the four groups (the prototype's placeholder).

## Variant swatches

Kit cards read the Colour option's Shopify swatches (Settings → Custom data, or the product's
Colour option → swatch). Without them they fall back to the prototype colours: Teal #1E9A9A,
Blue #2F6FDB, Pink #F06BAA, Black #17191A, Red #D7263D, Shocking Green #39D353, Purple #7B1E8F.
