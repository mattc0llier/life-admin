# Life Admin in Codex

**Let’s complete a document.** Open on this invitation and give the user a place to paste a link or upload a file. If they came from an open document, take them straight to that page. Home is always one click away.

[Run the browser prototype](README.md#try-the-document-flow) · [Four screens for phones](apps/desk/public/Life-Admin-Journey-iPhone.pdf) · [Earlier application study](docs/journey/first-study.md)

## The four screens

| 1. Open a document                                                                                         | 2. Check the answer                                                                                    |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| [![Start with a file or link](docs/desk/start.png)](docs/desk/start.png)                                   | [![Compare monthly pay with the cited employment letter](docs/desk/review.png)](docs/desk/review.png)  |
| **3. Place a signature**                                                                                   | **4. Find a signed copy**                                                                              |
| [![Preview Alex Morgan’s typed signature for the applicant field](docs/desk/sign.png)](docs/desk/sign.png) | [![Find the signed PDF using the Signed filter in Home](docs/desk/history.png)](docs/desk/history.png) |

Alex is applying to rent 84 Cedar Street. Their employment letter gives an annual salary. The form asks for monthly base pay. Alex checks the calculation, reads the clause about written notice, signs the applicant line and saves a separate PDF. They can come back through Home to get another copy.

```mermaid
flowchart TD
  A[Open Life Admin] --> B[Upload a file or paste a link]
  B --> C[Read and complete the document]
  D[Open a document from Codex] --> C
  C --> E[Check a field or read a clause]
  E --> C
  C --> F[Choose a signature field or point to the page]
  F --> G[Draw or type, then place the signature]
  G --> C
  C --> H[Finish and check the copy]
  H -->|Edit| C
  H -->|Confirm| I[Save a separate PDF]
  I --> J[Download]
  C --> K[Home]
  I --> K
  K -->|Draft| C
  K -->|Saved or signed| J
  K -->|New document| B
```

## What belongs on each screen

### Start

Use one input area with a paperclip action. Show **Open link** only when there is a link to open. Leave the file option available so a blocked link has an obvious fallback. Accept a dropped file as well. Keep the fictional example and, when available, the most recent draft below the input.

The browser study accepts a single PDF, JPG or PNG up to 20 MB. A pasted HTTPS link goes directly to the source with credentials omitted. The source must allow the browser to read the file. When a site requires sign-in, suggest downloading the file first. Avoid retaining the link, which may carry a private access token.

### Review

Give the page most of the window. Put page controls on the left, **Text** and **Sign** in the middle and **Finish** on the right. Open the supporting evidence beside the page on wide screens and immediately below it on phones. Let people dismiss the panel to read uninterrupted.

In the sample, the note for monthly pay quotes the employment letter on page 1. CAD $72,000 divided by 12 gives $6,000 per month. The bonus is discretionary. Alex can use the suggestion, enter an amount or leave the field blank. The final check attributes a manual answer to Alex. Changing the amount removes the previous signature.

The notice clause turns on the word **received**. Explain the difference between posting a letter on the deadline and the landlord receiving it by then. Flag what the text leaves open, including whether email counts. The example is fictional and illustrates how to read the wording.

### Sign and finish

1. Identify available PDF signature fields by name and page. Let the user decide which belongs to them. For a scan or unmarked document, let them choose a point on the page.
2. Offer **Draw** and **Type** with a blank starting state. Show the destination in the dialog. Apply the signature only after **Place signature**.
3. Keep the visible signature movable, resizable and removable. Store its position relative to the rotated page so zoom changes preserve the location.
4. At **Finish**, show the file, page count, number of signatures, unfilled signature fields and any sample answer. Require confirmation of signature placement before saving a signed copy. Other people’s fields may legitimately be empty.
5. Preserve the original file. Keep review controls and evidence out of the export. Show the saved PDF and let the user download it. No document is submitted.

**Signed** means the user confirmed a visible signature on this copy. No identity verification or certificate is provided. Some recipients require a different signing method. The prototype leaves encrypted, digitally signed and XFA documents to their original viewers.

### Home

Keep a searchable list ordered by last edit. The name, time, state and storage location should be legible at a glance.

| Filter | Meaning                                           | Open action      |
| ------ | ------------------------------------------------- | ---------------- |
| Drafts | Editable work, including unconfirmed signatures   | Resume the page  |
| Saved  | A copy saved without adding a signature           | View or download |
| Signed | A copy saved after confirming a visible signature | View or download |

Use the current tab by default. Make **Keep on this device** a separate decision, available in the document menu and when saving. Explain that local copies live in this browser profile and can be seen by others using it. Removing a document from Home has no effect on downloaded copies. A new document starts a new record.

## Visual language

Keep the [Index mark](apps/desk/public/mark.svg) small and monochrome. Reserve the editorial wordmark and burgundy palette for the website. In Codex, use the surrounding interface’s type, spacing, controls and focus treatment wherever available.

| Element       | Browser prototype                                                                                                                                                     |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typography    | Inter, 550 weight for the opening line, 600 for headings. Controls and supporting text use 13–16 px. Respect the type already in each document.                       |
| Surfaces      | White canvas, #F5F5F5 behind the page, #E8E8E8 separators, #1D1D1D primary ink.                                                                                       |
| Actions       | One dark primary action per decision. Keep secondary controls quiet and label icons for assistive technology.                                                         |
| Document      | Square paper edges, a fine shadow, pale blue editable locations and a soft yellow passage highlight. Indicate actions with words or outlines as well as colour.       |
| Small screens | Keep Home and the filename in reach. At 800 px and below, stack the evidence under the page, preserve page zoom and keep editing controls accessible while scrolling. |

## Where the prototype ends

The [browser study](apps/desk) handles local files, links, visible text and signatures, PDF export and local history. The letter, calculation and plain-language explanation are scripted for the fictional rental. It does not scan private Codex data or infer facts from uploaded files.

For the [OpenAI MCP Extensions](https://github.com/openai/mcp-extensions) implementation, connect the sidebar and file viewer to the same editor. Pass a user-selected file into the current workspace. Ask before reading additional records or sending selected passages to a model. Keep the file picker available when no file is in context.

For later tests, let people highlight any clause and choose **Explain**. Store an accepted answer with its source version, page, original line, calculation and destination field. When sources disagree, show both and leave the answer open. Keep prior copies unchanged. For a house purchase, test whether someone can trace a deposit to its source. For a visa application, test whether they can resolve a gap in travel dates. Show elapsed active time only when it has been measured.
