# Brand book

How SaleLinx looks and sounds, for the website and for anything made outside it: posts, ads, slides, emails. Colours, type sizes, spacing and corner sizes are in `docs/brand/tokens.css` (and `tokens.json`); logos, shop wordmarks, icons and example photos are in `docs/brand/assets/`; notes for each building block are in `docs/brand/components/`.

SaleLinx helps resellers run their Depop, Vinted and eBay shops from one panel. The look is a calm `beige` page, near black `ink`, one typeface, and the three shop colours in big flat blocks. Keep everything else quiet so those blocks stand out.

## The look in five rules

- Start on `beige`. Put content on `cream` cards. Use `ink` for one strong section or card at a time.
- Use the shop colours as large flat blocks, always in the order Depop, Vinted, eBay.
- Set everything in Hanken Grotesk. Headings are tight and heavy, everything else is regular.
- Round the corners generously and leave out shadows, gradients and outlines you don't need.
- Show the real panel with real looking listings. Never use abstract art or stock scenes.

## How we write

Write the way you would explain it to another reseller. Short, plain, specific.

- Say what a feature does, not what we call it inside the team.
- Use sentence case everywhere, including buttons and headings.
- Leave the full stop off headings, buttons and one line descriptions. Keep it in paragraphs.
- Don't use exclamation marks, emojis or long dashes. Use a comma, a full stop or a new sentence.
- Say "panel", not "side panel". Say "Free", not "£0/mo".
- Write the names as SaleLinx, Depop, Vinted and eBay.
- Don't repeat SaleLinx in every heading. If the logo is on the page, people know.
- SaleLinx sells worldwide. Never call it a UK product. Check the currency suits the audience.
- Only claim what you can show. No made up numbers, reviews or "best" claims.
- Never say that bots or automation are allowed or safe on Vinted.

| Where | Write | Not |
| --- | --- | --- |
| Main heading | Run every shop from one place | The ultimate all-in-one reselling solution |
| Lead line | Crosslist, answer offers and see your profit across Depop, Vinted and eBay | Supercharge your reselling workflow |
| Tool line | Sold on one shop, taken down from the others | Automated inventory synchronisation |
| Tool line | What you really made, after item costs and expenses | Advanced profit analytics |
| Video | How does SaleLinx work? | Watch the demo now! |
| Button | Get started, Add to Chrome, Try now, See pricing | Click here, Sign up today! |

Group the tools by the job they do: **List it**, **Get it seen**, **Sell it**, **After the sale**.

## Colour

Beige, cream and ink do most of the work. The shop colours bring the energy.

| Token | Use it for | Text on it |
| --- | --- | --- |
| `beige` | The page | `ink`, `muted` |
| `cream` | Cards and question rows | `ink`, `muted` |
| `band` | A slightly darker strip between sections | `ink`. `muted` only at 24px or larger |
| `ink` | Text, the main button, one dark section or card | `white`, `on-ink`, `on-ink-small` |
| `depop` | The Depop block | White logo, or white text at 24px or larger |
| `vinted` | The Vinted block | White logo, white text |
| `ebay` | The eBay block | `ink` logo, `ink` text. Never white |
| `green` | Main buttons, ticks and selected items inside the panel | `white` |
| `mint` | Good news chips inside the panel | `green`, `ink` |

- A shop colour always means that shop. Don't use Depop red for an error or eBay yellow for a highlight.
- Keep `green` inside the panel and pictures of it. Buttons on the website are `ink`.
- Don't add gradients, tints of the shop colours or a new accent.
- Use one `ink` card in a row at most. It marks the one to look at.

## Type

Hanken Grotesk, free from Google Fonts, for everything. Load weights 400 to 700.

- Headings use weight 650 with tight letter spacing. The bigger the text, the tighter it gets.
- Body text is 400. Buttons and menu links are 500. Questions are 600.
- Use `hero` once on a page. Every section after it uses `section`.
- Keep a heading to one or two short lines, with one `lead` line in `muted` under it.
- Don't use all capitals, italics or a second typeface.
- Drop the tight letter spacing for Arabic.

## Layout

- Keep content inside 1440px, with 56px at the sides on desktop, 24px on tablet and 16px on phones.
- Give sections `space-20` above and below on desktop, `space-14` on phones.
- Leave `space-12` between a section heading and its content, `space-8` on phones.
- Put `space-4` between cards and `space-6` or `space-8` inside them.
- Centre section headings. Left align the text inside cards.
- The one exception is the tool section, where "1 panel" steps to the right under "20 tools". Keep that diagonal for that heading only.

## Corners, lines and shadows

- Cards and colour blocks use `radius-card`, or `radius-card-phone` on small screens.
- Question rows use `radius-row`, buttons `radius-button`, badges `radius-badge`.
- When blocks sit side by side, round only the outer corners of the group.
- Separate things with space and a change of ground first. Use a `line` hairline only inside a card.
- Cards have no shadow. Only a phone or laptop mockup may cast one, and it should be soft.

## Buttons and states

- One `ink` button in a group, with one outlined button beside it at most.
- On `ink`, the main button turns white and the second gets a `line-on-ink` outline.
- On hover, change the colour only. Nothing moves, grows or glows.
- Keep a visible focus ring for keyboard users.
- On phones, buttons fill the row and stay at least 48px high.

## Logo

- Use the black lynx on `beige`, `cream` and white. Use the white lynx on `ink`.
- In a header the lynx is 28px high, to the left of "SaleLinx" at 19px in weight 600.
- Leave clear space around it of at least half the height of the lynx.
- Don't recolour it, tilt it, outline it or put it on a shop colour.

## Shop logos

- Use the real wordmarks from `docs/brand/assets/Shops/`. Never type the names in another font to stand in for a logo.
- Show all three together, in the order Depop, Vinted, eBay, looking the same size to the eye.
- White for Depop and Vinted on their colours, `ink` for eBay on yellow. All three go white on `ink`.
- They show where SaleLinx works. Never suggest that a shop owns, runs or approves SaleLinx.

## Pictures

- Lead with the product. Show the real panel on a laptop, an iPhone and a Samsung phone.
- Stand the devices in front of the shop colour blocks, with the logos clear below them.
- Take panel pictures at two or three times their size so they stay sharp.
- Shoot items flat or on a hanger, on a plain light background, one item to a picture.
- Use faces only as small round pictures for buyers and followers inside the panel.
- Never show a real buyer's name, picture or message.
- A video cover looks like a video: a wide card, a round `ink` play button in the middle, a plain question and the length.

## Icons

- Use the SaleLinx line icons in `docs/brand/assets/Icons/`: 24px grid, 1.5 line, round ends.
- Show them at 16 to 20px in the same colour as the text beside them.
- Keep one meaning for each icon. The list is in the README in that folder.
- Don't mix in another set, fill them in or use emojis instead.
- Use the official full colour marks for Chrome and Google Play, and the plain black mark for Apple.

## Motion

- Move things to explain, not to decorate. Show listings going from Vinted to Depop and eBay, or a chart drawing itself.
- One smooth move, with no pause halfway. Changes in the panel take about 0.4 seconds.
- Sections fade in and rise 14px over 0.55 seconds, once.
- Phones float up and down gently. The tool cards drift slowly.
- Everything stops, and still makes sense, when someone has reduced motion turned on.

## Posts, ads and slides

- Pick one ground: `beige`, or `ink` when it has to stop a scroll.
- One heading, one picture of the panel, and the three shop blocks along the bottom edge.
- Put the lynx in a corner, small. It signs the piece, it doesn't lead it.
- Give people time to read. One idea on screen at a time.

## Before it goes out

- Does it still look like SaleLinx with the logo covered?
- Are the shop colours in the right order, and used only for the shops?
- Is there one main button and one thing to look at?
- Would another reseller understand every line?
- Can you read all of it on a phone?
