# Project Plan — Pura Perla Clean Skin Ritual Advisor

## 1. Target Customer
- Pura Perla (`puraperla.mk`) customers, primarily informed women aged 30–65 who value natural, handmade, clean-formula skincare.
- Language: Macedonian (calm, clear, friendly, professional tone).
- Device focus: Mobile-first (works cleanly starting at `360px` wide), plus tablet, desktop, and print/PDF.

## 2. Project Requirements (Must-Haves)
- Use plain HTML, CSS, and vanilla JavaScript only (no frameworks, no build tools).
- Load starter-kit files unchanged: `products.js`, `questions.js`, `rules.js`, `data.js`, `test-cases.js`.
- Render dynamic data with `document.createElement()` and `textContent` only (never `innerHTML`, `outerHTML`, `insertAdjacentHTML`, or `document.write`).
- Ask all 16 official questions from `QUESTIONS`, one at a time, with progress bar (`Прашање X од 16`), Back button preserving previous answers, multi-select support for `problems`, and Macedonian validation messages.
- Stop early for normal skin (`skinType === 'normal'`) and immediately show the Basic routine (`GLOWY SKIN SERUM` + `THE ULTIMATE HYALURONIC MOISTURIZER`).
- Implement `getFlags(answers)` (15 boolean flags matching `FLAGS` in `rules.js`) and `getRoutine(answers)` (matching `ROUTINE_SETS` in exact order: 1, 2, 3, 4, 6, 5; fallback `BASIC_ROUTINE`).
- Pass all 14 test cases via `runTests(getRoutine)`.
- Display real product cards with name, collection, size, image (with fallback), out-of-stock label when `inStock === false`, and direct link to `puraperla.mk`.
- Show **no product prices** anywhere, plus the required price note and required medical disclaimer.
- Never collect, save, or send customer answers. No API keys or passwords.

## 3. Chosen Optional Extra (One Extra Only)
- **„Зачувај ја мојата рутина“ — Print / Save as PDF**
  - Dedicated `Испечати / Зачувај како PDF` button using `window.print()`.
  - Custom `@media print` stylesheet with Pura Perla logo, `Мојата рутина за нега` heading, step numbers, product names, product URLs, missing-item note (if any), and both disclaimers.
  - Hides interactive navigation, buttons, and footer clutter in PDF/print mode.

## 4. Customer Journey
1. **Welcome screen** — introduces the advisor in calm Macedonian copy with a `Започни прашалник` button.
2. **Questionnaire (1–16)** — one question at a time with progress bar, Back button, validation, and multi-select checkboxes on question 6 (`problems`).
3. **Normal-skin early stop** — if `skinType` is `normal` on question 3, stops immediately and jumps to the Basic routine.
4. **Result screen (`Мојата рутина за нега`)** — profile chips, recommended product cards with links to `puraperla.mk`, optional missing-item note (for Routine Set 5), print/PDF button, `Почни одново` button, medical disclaimer, and price disclaimer.

## 5. Basic Screen Wireframe

```
+--------------------------------------------+
| [Pura Perla Logo]   Советник   puraperla.mk|
+--------------------------------------------+

[ Welcome Screen ]
  Clean Skin Ritual Advisor
  Откријте ја вашата рутина за нега
  1. 16 кратки прашања
  2. Нормална кожа -> Основна рутина веднаш
  3. Мојата рутина за нега + PDF
  [      ЗАПОЧНИ ПРАШАЛНИК      ]

[ Question Screen ]
  Прашање 6 од 16                        38%
  [=============----------------]
  ГРУПА НА ПРАШАЊЕТО
  Текст на прашањето?
  ( ) Опција 1
  (*) Опција 2   <- selected
  ( ) Опција 3
  [ ! Порака за валидација ] (if empty)
  [ НАЗАД ]                  [ ПРОДОЛЖИ ]

[ Result Screen ]
  Мојата рутина за нега
  (Тип на кожа: ...) (Возраст: ...) (Време: ...)
  +------------+  +------------+  +------------+
  | [Чекор 1]  |  | [Чекор 2]  |  | [Чекор 3]  |
  | Image      |  | Image      |  | Image      |
  | Collection |  | Collection |  | Collection |
  | Name       |  | Name       |  | Name       |
  | [Види на   |  | [Види на   |  | [Види на   |
  | puraperla] |  | puraperla] |  | puraperla] |
  +------------+  +------------+  +------------+
  [ Зачувај ја мојата рутина: PDF / Почни одново ]
  [ Медицинска напомена + напомена за цени ]
```
