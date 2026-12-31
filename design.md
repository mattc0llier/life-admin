# Life Admin

**Design direction for the Codex extension · First draft**

Someone filling in a form should be able to answer three questions at any point. What will go on the form? Where did it come from? What will the other person see?

Keep the original document in view. Give the reader a margin for evidence, questions and decisions. Keep that margin out of the copy they share.

[Journey map](docs/journey/map.png) · [Interactive study](docs/journey/index.html) · [Visual styles](docs/journey/journey.css)

![Four linked layouts for the Cedar Street rental, from choosing records to saving a separate copy](docs/journey/map.png)

## The first journey

Alex Morgan is applying to rent an apartment at 84 Cedar Street. The form asks for monthly base pay. The employer quotes an annual salary and mentions a discretionary bonus. The proposed lease also contains a notice clause Alex wants to understand.

The four layouts are **successive views of the same case**. Alex should never have to choose a layout to get started.

| View                                     | What Alex sees                                                                                                                 | What moves the case forward                                                                                    |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| [Applications](docs/journey/cases.png)   | A register of current work, with one open file beside it. The form, lease and optional employment letter have different roles. | Choose which records may be used for Cedar Street. Open the form even if no supporting records are available.  |
| [Income review](docs/journey/income.png) | The proposed value on the original form, with its source, quoted line and calculation alongside.                               | Accept the calculation, enter a different amount or leave the field blank. Preserve the reason for the choice. |
| [Draft lease](docs/journey/lease.png)    | Section navigation, the original page and a plain-language explanation of the selected clause.                                 | Read the surrounding text. Keep a private question or continue to the preview.                                 |
| [Saved copies](docs/journey/history.png) | A clean copy alongside the list of included files, then a dated version history.                                               | Save a separate copy. Reopen any version to inspect its sources or start a revision.                           |

**Try it locally.** Open [the study](docs/journey/index.html) from the cloned repository and choose **Start with Alex**. All records are fictional. The study uses prewritten explanations, three selectable clauses, a single editable income field and illustrative timing. Saving creates a snapshot in this tab. Reloading clears the session. The other cases are context previews.

## How people enter and return

The proposed Codex implementation uses [OpenAI MCP Extensions](https://github.com/openai/mcp-extensions). Open Applications from the sidebar. When file handling is available, opening a supported form can go straight to the same source picker. Keep an in-app file picker as a fallback. Ask before accessing a file or sending selected text to Codex.

```mermaid
flowchart TD
  A[Open a form in Codex] --> B[Choose records for this application]
  H[Resume an application] --> B
  B --> C{Does the evidence support the answer?}
  C -->|Yes| D[Check the cited line and calculation]
  C -->|Missing or conflicting| E[Add a source, enter an answer or leave blank]
  E -->|New evidence| C
  D --> F[Review the draft]
  E -->|Manual answer or blank| F
  F -->|Explain a clause| G[Read the original and the margin note]
  G --> F
  F --> P[Preview only the files to be shared]
  P -->|Edit| F
  P --> S[Save a separate version]
  S -->|Revise later| H
  S -->|Receipt or user confirmation| T[Record submission]
```

A saved version and an application have separate histories. The application can be waiting for a reply while a new draft is in progress. A new payslip can change a suggestion in the current draft. It must never rewrite the values or citations in an older copy.

## Visual language

Use **Margin** with the **Index** mark. The [three stacked tabs](apps/web/public/life-admin-symbol.svg) identify Life Admin in a compact surface. Use the [full wordmark](apps/web/public/life-admin.svg) once in a wide header. Preserve its proportions. Keep italic type for the wordmark and occasional editorial emphasis on the website.

| Role           | Colour    | Use                                                        |
| -------------- | --------- | ---------------------------------------------------------- |
| Ink            | `#251E1B` | Headings, original wording and values                      |
| Secondary text | `#665E57` | Source locations, dates and contextual help                |
| Burgundy       | `#801F36` | Primary action, focus, selected row and active margin rule |
| Evidence       | `#F6DF98` | The exact words or amount that support the claim           |
| Selection      | `#F4E9E7` | Current application, paired with a burgundy edge           |
| Paper          | `#FFFEFA` | Original document or saved copy                            |
| Workspace      | `#F0EEE8` | Surface behind the page during review                      |
| Canvas         | `#FAF9F5` | Application register, navigation and marketing page        |
| Rule           | `#D7D0C6` | Quiet separators between related rows                      |

**Typography.** Set journey titles in [Source Serif 4](apps/web/public/fonts) Semibold (600) at 34–58 px. Use 22–36 px for section headings. Balance multi-line titles and set the optical size to 30 to keep fine strokes visible on phones. Keep Instrument Serif in the wordmark. Use Inter at 15–17 px for explanations, 14 px for controls and 13 px for secondary information. Use tabular figures for amounts. Keep currency and value on the same line. Respect the typography of the actual source. The sample lease uses a conventional 19 px document serif.

**Layout.** Start with an 8 px spacing rhythm. Give a paper page a fine rule, square corners and a quiet shadow. Keep lists flat and actions close to the relevant decision. Use a 5 px radius for primary buttons and a minimum height of 48 px. The register’s illustration helps distinguish the selected property. Keep illustrations out of the recipient’s file. Avoid extra badges, decorative numbers, repeated labels and claims about speed or accuracy.

**Smaller surfaces.** At 1120 px move the lease contents above the page. At 920 px stack the form and evidence. Keep the selected field, citation and way back available in the reading order. A narrow Codex sidebar should offer a case and next action, with the full document in the workspace. Keep zoom and scroll position when returning from a source.

## Behaviour that earns trust

### Show how an answer was obtained

> **Monthly base pay · CAD $6,000 suggested**
>
> “Alex Morgan’s annual base salary is CAD $72,000.”
>
> Employment letter, page 1 · $72,000 ÷ 12 months
>
> The form asks for base pay. The separate bonus is excluded.

Open the cited page at the highlighted line. Preserve the name of the applicant, document version, page, passage, calculation and destination field. Distinguish copied, formatted, calculated and user-entered answers. If Alex enters $6,300, attribute that value to Alex. Recheck the calculation if the letter changes. Withdrawing access removes dependent suggestions from the working draft.

- **Conflict or unreadable text.** Show both sources or the uncertain scan. Ask one question. Leave the value unresolved until the user decides.
- **Missing information.** Allow a clearly labelled incomplete draft. Leave the destination field empty.
- **Consent, declarations and signatures.** Leave these decisions with the applicant.

### Explain wording in context

Highlight a small number of consequential phrases about deadlines, cost, renewal, cancellation or data sharing. Offer the same explanation on focus, tap and text selection. Quote the relevant passage and distinguish the document’s wording from legal advice.

For the sample notice clause, explain that the date of **receipt** matters. Suggest asking whether email counts. Avoid inventing a deadline, legal conclusion or permitted delivery method.

### Protect the copy

Default to the current case. Ask separately before retaining a fact for reuse. Organise reusable details by identity, contact, address history, work and income, household and travel. Keep each approved use linked to the specific source version.

Before export, show the exact pages and attachments. Omit review highlights, citations, private questions and activity summaries from the shared document. Keep **Saved** and **Submitted** distinct. Record submission only after user confirmation or a verified receipt.

After saving, offer a small, optional summary of active time, accepted suggestions and resolved conflicts. Exclude idle time. Compare with the user’s own history only when at least three similar reviews exist. Keep donations and installer pricing on the website.

## Review before building

- Can Alex verify $6,000, see why the bonus was excluded and correct the figure without losing the source?
- Can Alex remove the employment letter, start a revision and keep it excluded?
- Can a keyboard or touch user move from the notice clause to its explanation and back? Provide visible focus, descriptive control names and at least 4.5:1 contrast for body text.
- Can Alex save two versions, recover the original amount and identify exactly what a recipient would receive?
- Can a buyer distinguish a bank transfer from proof of a gift? Can a visitor visa applicant spot conflicting travel dates? Use these as the next two tests of the same design.
