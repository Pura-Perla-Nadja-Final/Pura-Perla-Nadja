# Pura Perla – Clean Skin Ritual Advisor

Web advisor built with plain HTML, CSS, and vanilla JavaScript for **Pura Perla** (`puraperla.mk`), a natural, handmade cosmetics brand from Skopje.

Customers answer Pura Perla's official skin questionnaire and receive a recommended skincare routine made of real Pura Perla products, chosen by the client's original decision matrix, with direct links to `puraperla.mk` and a print/save-as-PDF summary.

- **Live URL (Netlify):** _[Add your live Netlify URL after deployment]_

## Technologies Used
- HTML5 (`app.html`)
- CSS3 with responsive mobile-first layout and dedicated `@media print` stylesheet (`styles.css`)
- Vanilla JavaScript (`app.js` and `analysis.js`) using DOM APIs (`document.createElement` and `textContent` only — no `innerHTML`)
- Optional Netlify serverless functions for secure OpenAI vision processing and a Pura Perla cart bridge
- Official Pura Perla fonts (`Poppins` and `Open Sans` for Macedonian Cyrillic) and brand palette (`#04626c`, `#f0a945`, `#faf8f4`, `#232323`)

## File Structure

| File | Purpose |
|---|---|
| `app.html` | Main application page loading client data files and `app.js` in SPEC.md order |
| `styles.css` | Brand styling, responsive layout (360 px mobile to desktop), and print/PDF styles |
| `app.js` | Application logic: welcome screen, questionnaire, `getFlags()`, `getRoutine()`, result screen, print trigger |
| `analysis.js` | Gender/age route choice, dedicated AI photo preparation flow, and cart UI |
| `netlify/functions/analyze-skin.js` | Prepared server-side OpenAI vision request; not activated in the customer UI until API verification and approval |
| `netlify/functions/cart-add.js` | Secure cart bridge contract; requires Pura Perla administrator-provided bridge URL and token |
| `products.js` | Starter-kit client data: `PRODUCTS` (43 real products from puraperla.mk) — unchanged |
| `questions.js` | Starter-kit client data: `QUESTIONS` (16 questions) — unchanged |
| `rules.js` | Starter-kit client data: `FLAGS`, `ROUTINE_SETS`, `BASIC_ROUTINE` — unchanged |
| `data.js` | Starter-kit sample weather data (not used in this version) — unchanged |
| `test-cases.js` | Starter-kit official 14 test cases and `runTests(getRoutine)` — unchanged |
| `plan.md` | Target customer, requirements, chosen optional extra, customer journey, and wireframe |

## How to Run Locally
1. Open `app.html` directly in any modern browser (Chrome, Edge, Firefox, Safari).
2. The questionnaire-only route works directly from `app.html`.
3. Real AI photo analysis and cart addition require a Netlify deployment with the server environment variables described below.

## How the Questionnaire Works
- Displays all 16 questions from `QUESTIONS` one at a time, with a progress bar (`Прашање X од 16`).
- Single-choice questions save the answer on click and move forward smoothly; multi-select question `problems` toggles checkboxes and advances with `Продолжи`.
- `Назад` returns to the previous question while preserving earlier answers.
- Trying to continue without selecting an option shows a clear validation message in Macedonian.
- **Early stop:** If `skinType` is `'normal'`, the questionnaire stops immediately and shows the Basic routine (`GLOWY SKIN SERUM` + `THE ULTIMATE HYALURONIC MOISTURIZER`).
- All answers stay in memory inside the `answers` object for the current page session only — nothing is saved or sent anywhere.

## How the Routine Logic Works
1. **`getFlags(customerAnswers)`** converts the customer's answers into the 15 boolean flags listed in `FLAGS` (`rules.js`): `oily`, `dry`, `tight`, `sensitive`, `pores`, `peeling`, `spots`, `blackheads`, `acneRed`, `acneWhiteOrNone`, `anyAcne`, `under14`, `over20`, `shortRoutine`, and `longRoutine`.
2. **`getRoutine(customerAnswers)`**:
   - Returns `BASIC_ROUTINE` immediately when `skinType === 'normal'`.
   - Otherwise calls `getFlags()` and uses `find()`, `every()`, and `some()` on `ROUTINE_SETS` in its exact client order (`1, 2, 3, 4, 6, 5`) to pick the first set where every `needs` flag is `true` and no `mustNot` flag is `true`.
   - If no set matches, falls back to `BASIC_ROUTINE`.
   - Maps product IDs to full product objects from `PRODUCTS` using `map()`, `find()`, and `filter()`.

## Running the 14 Official Test Cases
1. Open `app.html` in Chrome or Edge.
2. Open DevTools (`F12`) and go to the **Console** tab.
3. Run:
   ```js
   runTests(getRoutine)
   ```
4. All 14 cases print in a table and the result reports `14 of 14 tests passed` (returning `true`).

## Optional Extra: Print / Save Routine as PDF
- On the result screen, the **„Зачувај ја мојата рутина“** card includes an **„Испечати / Зачувај како PDF“** button that calls `window.print()`.
- Dedicated `@media print` CSS hides navigation and interactive buttons and formats a clean A4 sheet with the Pura Perla logo, `Мојата рутина за нега` heading, step numbers, real product names, direct `puraperla.mk` links, any missing-item note, the required medical disclaimer, and the price disclaimer.

## Prices & Disclaimers
- No product prices are displayed anywhere in the app or printable PDF.
- The result screen and printable PDF always include:
  - **Medical disclaimer:** „Овој советник дава општи предлози за нега, не медицински совет. За проблеми со кожата, консултирајте дерматолог.“
  - **Price disclaimer:** „Цените на производите може да се променат. За актуелни информации, посетете ја официјалната веб-страница на Pura Perla.“

## Preparing for GitHub and Netlify Deployment
1. **Files to upload to GitHub:** `app.html`, `styles.css`, `app.js`, `products.js`, `questions.js`, `rules.js`, `data.js`, `test-cases.js`, `plan.md`, `README.md`.
2. **Deploy on Netlify:**
   - Sign in to Netlify and choose **Add new site → Import an existing project**.
   - Connect your GitHub repository.
   - Leave the build command empty and set the publish directory to `.` (root).
   - Deploy and copy the live URL into this README and your portfolio link.
3. **Link from your portfolio:** Point the advisor navigation link in your portfolio HTML to `app.html` (or your live Netlify URL followed by `/app.html`).

## AI and Cart External Requirements

### AI vision
- The customer-facing AI photo screen is currently in development and shows **„AI анализата е во подготовка и ќе биде достапна наскоро.“**
- The photo preview is local only, and the current UI does not send the photograph to any AI service.
- `netlify/functions/analyze-skin.js` is a prepared server-side OpenAI integration, but it is not activated until API verification, privacy approval, and technical testing are complete.
- Set `OPENAI_API_KEY` in the Netlify environment. Never put the key in `app.js`, `analysis.js`, or `app.html`.
- Optional: set `OPENAI_MODEL` to an approved vision-capable model; the default is `gpt-4o-mini`.
- The server sends the image to OpenAI only after explicit customer consent, uses `store:false`, and does not save the image to disk.
- OpenAI API data is not used for model training by default, but abuse-monitoring retention can apply. For a stricter privacy requirement, the Pura Perla administrator should request OpenAI Zero Data Retention or Modified Abuse Monitoring approval.

### Pura Perla cart
- The official Pura Perla OpenCart site exposes `index.php?route=checkout/cart/add`, but the current site does not provide CORS or a public external API.
- The cart endpoint also depends on the customer's active OpenCart session.
- A Pura Perla developer must provide an approved server-side cart bridge endpoint that can preserve the active OpenCart session and accept exact product IDs/options.
- Set `PURA_PERLA_CART_BRIDGE_URL` and `PURA_PERLA_CART_BRIDGE_TOKEN` in the Netlify environment.
- Until that bridge is provided, the app shows a clear Macedonian error and does not claim that products were added.
