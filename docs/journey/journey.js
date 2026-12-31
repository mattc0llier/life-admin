// A visual study. Every value comes from this fictional packet or this tab.
const $ = (query) => document.querySelector(query);
const main = $("main");
const dialog = $("dialog");
const icons = {
  arrow: "M4 12h16m-6-6 6 6-6 6",
  chevron: "m9 5 7 7-7 7",
  back: "M20 12H4m6-6-6 6 6 6",
  close: "M6 6l12 12M6 18 18 6",
  tick: "m4 12 5 5L20 6",
  file: "M5 3h9l5 5v13H5ZM14 3v6h5M9 13h6M9 17h4",
  history: "M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2",
  expand: "M9 5H5v4M15 5h4v4M9 19H5v-4m10 4h4v-4",
  map: "M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2zM9 3v16m6-14v16",
};
function icon(name) {
  return `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
}
const screens = [
  [
    "cases",
    "Applications",
    "Choose records",
    "Choose whether to use Alex’s employment letter.",
  ],
  [
    "income",
    "Income review",
    "Check an answer",
    "Compare monthly pay with the employer’s wording.",
  ],
  [
    "lease",
    "Draft lease",
    "Read the clause",
    "Check when written notice has to arrive.",
  ],
  [
    "history",
    "Saved copies",
    "Keep a copy",
    "Preview the form and revisit a saved version.",
  ],
];
const cases = [
  ["Cedar Street", "Rental application", "Check income", "8 May"],
  ["Canadian visitor visa", "Travel", "Check travel dates", "5 May"],
  ["14 Ash Grove", "Home purchase", "Copy saved", "21 Apr"],
];
const newReview = () => ({
  selectedCase: 0,
  includeLetter: true,
  decision: null,
  section: 8,
  notes: new Set(),
  copies: [],
  preview: false,
  version: 0,
});
let state = newReview();
const route = () => location.hash.slice(1) || "map";
const money = (n) =>
  "$" + n.toLocaleString("en-CA", { maximumFractionDigits: 2 });
const salary = 72000;
const calculated = { value: salary / 12, source: "Employment letter, page 1" };
const isSaved = () => state.copies.length > 0 && !state.preview;
const workedExample = () =>
  !state.copies.length &&
  !state.preview &&
  !state.decision &&
  state.includeLetter;
const action = (name, label, arrow = true) =>
  `<button class="primary" data-do="${name}">${label}${arrow ? icon("arrow") : ""}</button>`;

function mapPage() {
  return `<section class="journey">
   <h1>A rental application from start to finish</h1>
   <p class="lead">Follow Alex Morgan’s application for 84 Cedar Street. Open any view to try it with fictional records.</p>
   <ol class="stops">${screens
     .map(
       ([url, screen, title, copy]) => `
      <li><a href="#${url}"><img width="1440" height="920" src="${url}.png" alt="${screen} layout">
       <span class="track" aria-hidden="true"></span><h2>${title}</h2><p>${copy}</p></a></li>`,
     )
     .join("")}
   </ol>
   <div class="return-paths">
     <div><h3>Missing evidence?</h3><p>Leave income blank or enter it yourself. The review shows who supplied the answer.</p></div>
     <div><h3>Need to make a correction?</h3><p>Reopen a saved copy to start a new version. Earlier copies keep their original answers.</p></div>
     <a class="primary" href="#cases">Start with Alex ${icon("arrow")}</a>
   </div>
 </section>`;
}
function caseList() {
  const ix = state.selectedCase;
  const [name] = cases[ix];
  const status = isSaved()
    ? "Copy saved"
    : state.decision
      ? "In review"
      : "Check income";
  return `<div class="register">
   <section class="index">
     <h1>Applications</h1>
     <p class="lead">Alex Morgan’s personal records</p>
     <div class="ledger">
       <div class="legend"><span>Application</span><span>Status</span><span>Updated</span></div>
       ${cases
         .map(
           (
             [title, type, next, updated],
             i,
           ) => `<button class="case" data-do="case" data-case="${i}" aria-pressed="${i === ix}" aria-controls="case-detail">
        <span><strong>${title}</strong><small>${type}</small></span>
        <span>${i === 0 ? status : next}</span><span>${updated}</span>${icon("chevron")}</button>`,
         )
         .join("")}
     </div>
     <button data-do="history" class="under history-link">${icon("history")} View Cedar Street copies</button>
   </section>
   <section class="dossier sheet" id="case-detail" aria-live="polite">
    ${
      ix === 0
        ? `<img src="cedar-house.svg" alt="" class="house">
      <h2>84 Cedar Street</h2><p>Toronto, Ontario</p>
      <div class="documents">
        <div>${icon("file")} Rental application <small>Form</small></div>
        <div>${icon("file")} Draft lease <small>For review</small></div>
        <label><input type="checkbox" id="include-letter" autocomplete="off" ${state.includeLetter ? "checked" : ""}> Employment letter <small>Income</small></label>
      </div>
      <p class="scope">${icon("lock")} Use selected records only for this application.</p>
      ${isSaved() ? action("history", "View saved copy") : action("begin", state.decision ? "Resume review" : "Review application")}`
        : `<h2>${name}</h2><p>${cases[ix][1]}</p><div class="other">
      ${ix === 1 ? "The dates on the invitation and itinerary differ. Check the intended arrival date before filling in the form." : "A copy of the deposit breakdown was saved on 21 April. There’s no record of submission."}
      </div><p>This walkthrough follows Alex’s rental application.</p>
      <button class="under" data-do="case" data-case="0">${icon("back")} Back to Cedar Street</button>`
    }
   </section></div>`;
}
function field(label, value) {
  return `<div class="field"><small>${label}</small><b>${value}</b></div>`;
}
function formPage(answer, editing) {
  const amount = answer
    ? answer.value
    : state.includeLetter
      ? calculated.value
      : null;
  return `<article class="sheet application">
  <div class="paper-head"><span>Cedar Street Properties</span><span>Toronto, ON</span></div>
  <h2>Rental application</h2>
  <div class="subline">84 Cedar Street, Unit 4</div>
  <h3>Applicant</h3>
  <div class="fields">${field("Given name", "Alex")}${field("Family name", "Morgan")}</div>
  <h3>Employment</h3>
  <div class="fields">${field("Employer", "Linden Press")}${field("Position", "Book designer")}</div>
  <div class="amount ${editing ? "emphasis" : ""}">
    <span>Monthly base pay before deductions <small>Canadian dollars${editing && !answer && state.includeLetter ? " · Suggested" : ""}</small></span>
    <strong>${amount === null ? (editing ? "Blank" : "") : money(amount)}</strong>
  </div>
  <div class="paper-foot"><span>Application for tenancy</span><span>Page 1 of 1</span></div>
 </article>`;
}
function sourceQuote() {
  return `<p class="quote">“Alex Morgan’s <mark>annual base salary is CAD $72,000</mark>. A discretionary bonus may be paid separately.”</p>`;
}
function income() {
  return `<div class="desk">
  <div class="canvas">${formPage(state.decision, true)}</div>
  <section class="inspector">
   <a class="back" href="#cases">${icon("back")} Application records</a>
   <h1>Monthly base pay</h1>
   ${
     state.includeLetter
       ? `
    <p class="reason">The form asks for base pay before deductions. The employer lists the bonus separately, so it’s excluded.</p>
    <div class="citation">
      <button class="under" data-do="letter" aria-haspopup="dialog">${icon("file")} Employment letter, page 1 ${icon("expand")}</button>
      ${sourceQuote()}
    </div>
    <div class="formula"><div><small>Annual salary</small>$72,000</div><span>÷</span><div><small>Months</small>12</div><span>=</span><div><small>Monthly pay</small>$6,000</div></div>
    `
       : `<p class="reason">The employment letter is outside this review. Add it to check the calculation, enter your own figure or keep this field blank.</p>`
   }
    ${state.decision ? `<p class="changed">Current draft · ${state.decision.value === null ? "Blank" : money(state.decision.value)} · ${state.decision.source}</p>` : ""}
    <div class="actions">
      ${state.includeLetter ? action("accept", "Use $6,000", false) : action("include", "Use employment letter", false)}
      <button class="under" data-do="edit">${state.includeLetter ? "Edit amount" : "Enter amount"}</button>
      <button class="under" data-do="blank">Leave blank</button>
    </div>
    ${state.decision ? `<a class="under continue" href="#lease">Continue with current draft ${icon("arrow")}</a>` : ""}
  </section>
 </div>`;
}
const clauses = {
  7: [
    "Rent",
    "Rent is payable on the first day of each month.",
    "Payment is due on the first day of each month.",
    "Which payment methods does the landlord accept?",
  ],
  8: [
    "Written notice",
    "Written notice must be received no less than 60 days before the end of the term.",
    "Your notice needs to reach the landlord at least 60 days before the term ends. Posting it on the last day could be too late.",
    "Does email count as written notice, and how will you confirm receipt?",
  ],
  9: [
    "Keys",
    "All keys must be returned on the last day of occupancy.",
    "Return every key on the day you move out.",
    "Who can collect the keys if the office is closed?",
  ],
};
function lease() {
  const section = state.section;
  const [name, , explanation, question] = clauses[section];
  return `<div class="reading">
  <aside class="contents"><a href="#income" class="back">${icon("back")} Income</a>
    <h2>Draft lease</h2><p>Page 3 of 5</p>
    ${Object.entries(clauses)
      .map(
        ([number, [title]]) =>
          `<button data-do="section" data-id="${number}" aria-pressed="${section === +number}">${number}. ${title}</button>`,
      )
      .join("")}
  </aside>
  <article class="sheet lease">
   <div class="paper-head"><span>84 Cedar Street</span><span>Draft lease</span></div>
   <h1>Terms of tenancy</h1>
   ${Object.entries(clauses)
     .map(
       ([number, [title, text]]) => `<section>
    <h3>${number}. ${title}</h3>
    <button data-do="section" data-id="${number}" aria-pressed="${section === +number}"><span>${text}</span></button>
    </section>`,
     )
     .join("")}
   <div class="paper-foot"><span>Cedar Street Properties</span><span>Page 3 of 5</span></div>
  </article>
  <section class="margin">
    <div class="annotation" aria-live="polite"><p>Draft lease, section ${section}</p>
      <h2>${name} in plain English</h2><p>${explanation}</p>
      <h3>Ask the landlord</h3><p>${question}</p>
      <button class="under" data-do="note" aria-pressed="${state.notes.has(section)}">${state.notes.has(section) ? icon("tick") + " In your private notes" : "Keep this question"}</button>
    </div>
    ${action("preview", state.decision ? "Preview application" : "Check income")}
  </section>
 </div>`;
}
function history() {
  const samples = workedExample();
  const saved = isSaved() || samples;
  const versions = samples ? [calculated] : state.copies;
  const answer = saved
    ? versions[state.version]
    : state.decision || { value: null, source: "Left blank" };
  const incomplete = answer.value === null;
  return `<div class="archive">
  <section class="record">
   <a class="back" href="${saved ? "#cases" : "#lease"}">${icon("back")} ${saved ? "Applications" : "Draft lease"}</a>
   <h1>${saved ? "Saved copies" : "Review your copy"}</h1>
   <p class="lead">84 Cedar Street · Rental application</p>
   ${
     saved
       ? `<div class="versions">${versions
           .map(
             (
               v,
               i,
             ) => `<button class="version" data-do="version" data-id="${i}" aria-pressed="${i === state.version}">
       <span>Version ${i + 1} <small>${samples ? "Worked example · " : ""}8 May · ${v.value === null ? "Incomplete draft" : money(v.value) + " monthly"}</small></span>${icon("chevron")}</button>`,
           )
           .reverse()
           .join("")}</div>
       <h2>Saved privately</h2>
       <p>Not submitted. The saved form contains only the details on the page. Supporting records and notes stay separate.</p>`
       : `<h2>What’s in the copy?</h2>
       <div class="manifest"><div>${icon("file")} Rental application <span>1 page</span></div></div>
       <p>The draft lease, employment letter and private notes stay out of this copy. Nothing will be sent.</p>`
   }
   <div class="receipt">
    <span>Monthly base pay</span><strong>${incomplete ? "Blank" : money(answer.value)}</strong>
    ${answer.source === calculated.source ? `<button data-do="letter" class="under">Employment letter, page 1 ${icon("expand")}</button>` : `<small>${answer.source}</small>`}
   </div>
   ${!saved && state.notes.size ? `<button class="under" data-do="notes">Review private questions (${state.notes.size})</button>` : ""}
   ${incomplete ? '<p class="missing">Income is missing. This copy is an incomplete draft.</p>' : ""}
   ${saved ? `<p class="timing">Sample session · 6 min active · ${answer.source === calculated.source ? "1 calculated answer used" : "No calculated answers used"}</p>` : ""}
   <div class="actions">${saved ? action("revise", "Start a revision") : action("save", incomplete ? "Save incomplete draft" : "Save sample copy", false)}
   ${saved ? "" : '<a href="#income" class="under">Edit income</a>'}</div>
  </section>
  <div class="file-copy">${formPage(answer, false)}</div>
 </div>`;
}

function modal(title, html) {
  dialog.innerHTML = `<div class="modal-title"><h2 id="dialog-title">${title}</h2><button data-do="close" aria-label="Close">${icon("close")}</button></div>${html}`;
  if (!dialog.open) dialog.showModal();
}
function showLetter() {
  modal(
    "Employment letter",
    `<div class="letter">
 <div class="paper-head"><span>Linden Press</span><span>6 May · Page 1 of 1</span></div>
 <p>To whom it may concern,</p>
 <p>Alex Morgan works full time at Linden Press as a book designer.</p>
 ${sourceQuote()}
 <p>Yours sincerely,<br>Robin Chen<br>Director of People, Linden Press</p></div>
 <button class="under" data-do="close">${icon("back")} Return to application</button>`,
  );
}
const views = { map: mapPage, cases: caseList, income, lease, history };
function render(resetFocus = false) {
  const key = Object.hasOwn(views, route()) ? route() : "map";
  const title =
    key === "history" && !isSaved() && !workedExample()
      ? "Review copy"
      : screens.find((item) => item[0] === key)?.[1] || "Journey map";
  document.title = `${title} · Life Admin`;
  if (key === "income" || key === "lease") state.selectedCase = 0;
  $("nav").innerHTML =
    key === "map"
      ? ""
      : key === "cases"
        ? `<span>Applications</span>`
        : `<a href="#cases">Applications</a>${icon("chevron")}<span>Cedar Street</span>${icon("chevron")}<span>${title}</span>`;
  $("#map-link").innerHTML = icon("map") + " Journey map";
  $("#map-link").hidden = key === "map";
  main.innerHTML = views[key]();
  $(".tools").hidden = false;
  if (resetFocus) {
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}
function go(key) {
  if (route() === key) render(true);
  else location.hash = key;
}
function decide(answer) {
  state.decision = answer;
  state.preview = true;
  go("lease");
}
const actions = {
  case: (b) => {
    state.selectedCase = +b.dataset.case;
    render();
    $(`[data-case="${state.selectedCase}"]`).focus({ preventScroll: true });
    if (matchMedia("(max-width:920px)").matches)
      $("#case-detail").scrollIntoView({ block: "nearest" });
  },
  about: () =>
    modal(
      "About this sample",
      `<p>Explore Alex’s fictional rental application. Opening a later view from the map shows a worked example. Records, dates and active time are illustrative.</p><p>Changes last until you reload or reset. No files are uploaded, saved to disk or submitted. The sample lease is for design research and provides no legal advice.</p><div class="actions">${action("reset", "Reset example", false)}<button class="under" data-do="close">Return</button></div>`,
    ),
  close: () => dialog.close(),
  reset: () => {
    dialog.close();
    state = newReview();
    go("map");
  },
  begin: () => go("income"),
  history: () => {
    if (!state.copies.length)
      return modal(
        "Saved copies",
        "<p>There are no saved Cedar Street copies in this session. Review the application and save a sample to see it here.</p>" +
          action("start", "Review Cedar Street"),
      );
    state.preview = false;
    go("history");
  },
  start: () => {
    dialog.close();
    state.selectedCase = 0;
    go("cases");
  },
  include: () => {
    state.includeLetter = true;
    render(true);
  },
  letter: showLetter,
  accept: () => decide(calculated),
  edit: () => {
    modal(
      "Monthly base pay",
      `<form><label for="value">Enter a fictional monthly amount in Canadian dollars</label>
    <input autocomplete="off" id="value" type="number" min="0" max="99999999" required step="0.01" value="${state.decision ? (state.decision.value ?? "") : state.includeLetter ? salary / 12 : ""}" autofocus>
    <p>The draft will credit you as the source for this amount.</p>
    <button class="primary">Use my amount</button></form>`,
    );
    $("#value").select();
  },
  blank: () => decide({ value: null, source: "Left blank" }),
  section: (b) => {
    state.section = +b.dataset.id;
    const origin = b.closest(".contents") ? ".contents" : ".lease";
    render();
    $(`${origin} [data-id="${state.section}"]`).focus({ preventScroll: true });
    if (matchMedia("(max-width:920px)").matches)
      $(".annotation").scrollIntoView({ block: "nearest" });
  },
  note: (b) => {
    const id = state.section;
    if (state.notes.has(id)) state.notes.delete(id);
    else state.notes.add(id);
    b.innerHTML = state.notes.has(id)
      ? icon("tick") + " In your private notes"
      : "Keep this question";
    b.setAttribute("aria-pressed", state.notes.has(id));
  },
  notes: () =>
    modal(
      "Private questions",
      [...state.notes]
        .map(
          (id) =>
            `<p><b>Draft lease, section ${id}</b><br>${clauses[id][3]}</p>`,
        )
        .join("") +
        '<button class="under" data-do="close">Back to preview</button>',
    ),
  preview: () => {
    if (!state.decision) return go("income");
    state.preview = true;
    go("history");
  },
  save: () => {
    state.copies.push(
      state.decision
        ? { ...state.decision }
        : { value: null, source: "Left blank" },
    );
    state.version = state.copies.length - 1;
    state.preview = false;
    render(true);
  },
  version: (b) => {
    state.version = +b.dataset.id;
    render();
    $(`[data-do="version"][data-id="${state.version}"]`).focus({
      preventScroll: true,
    });
  },
  revise: () => {
    state.decision = { ...(state.copies[state.version] || calculated) };
    if (!state.includeLetter && state.decision.source === calculated.source)
      state.decision = null;
    state.preview = true;
    go("income");
  },
};
document.addEventListener("click", (e) => {
  const button = e.target.closest("[data-do]");
  if (button) actions[button.dataset.do](button);
});
document.addEventListener("change", (e) => {
  if (e.target.id === "include-letter") {
    state.includeLetter = e.target.checked;
    if (!state.includeLetter && state.decision?.source === calculated.source) {
      state.decision = null;
    }
    render();
    $("#include-letter").focus({ preventScroll: true });
  }
});
dialog.addEventListener("submit", (e) => {
  e.preventDefault();
  const value = $("#value").valueAsNumber;
  dialog.close();
  decide({ value, source: "Entered by you" });
});
window.addEventListener("hashchange", () => {
  dialog.close();
  render(true);
});
render();
