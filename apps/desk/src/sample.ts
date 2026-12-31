import { PDFDocument, StandardFonts, grayscale } from "pdf-lib";

const width = 560;
const height = 704;
const left = 44;
const right = width - left;
const mid = 294;

// The review surface measures from the top left. PDF drawing starts at the bottom.
function spot(x: number, top: number, w: number, h: number, label: string) {
  return {
    x: x / width,
    y: top / height,
    width: w / width,
    height: h / height,
    page: 1 as const,
    label,
  };
}

export const signatureSpot = spot(left, 570, 276, 62, "Applicant signature");
export const incomeSpot = spot(340, 343, right - 340, 35, "Monthly base pay");
export const noticeSpot = spot(left, 441, right - left, 48, "Written notice");

export async function samplePdf(
  monthly: string,
  date = "",
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create({ updateMetadata: false });
  pdf.setTitle("Rental application – 84 Cedar Street, Unit 4");
  const page = pdf.addPage([width, height]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const title = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const ink = grayscale(0.08);
  const secondary = grayscale(0.32);

  function text(
    value: string,
    x: number,
    baseline: number,
    size: number,
    font = regular,
    color = ink,
  ) {
    page.drawText(value, { x, y: height - baseline, size, font, color });
  }

  function rule(top: number, x = left, end = right, thickness = 0.55) {
    const y = height - top;
    page.drawLine({
      start: { x, y },
      end: { x: end, y },
      thickness,
      color: secondary,
    });
  }

  function section(label: string, baseline: number) {
    text(label, left, baseline, 15, bold);
    rule(baseline + 10);
  }

  function field(label: string, value: string, x: number, baseline: number) {
    text(label, x, baseline, 11, regular, secondary);
    text(value, x, baseline + 22, 14);
  }

  text("Cedar Street Properties", left, 42, 12, bold);
  const identifier = "Fictional sample";
  text(
    identifier,
    right - regular.widthOfTextAtSize(identifier, 10),
    42,
    10,
    regular,
    secondary,
  );
  rule(54, left, right, 1);

  text("Rental application", left, 99, 33, title);
  text("84 Cedar Street, Unit 4, Toronto, Ontario", left, 123, 13);

  section("Applicant", 168);
  field("Given name", "Alex", left, 202);
  field("Family name", "Morgan", mid, 202);

  section("Employment", 266);
  field("Employer", "Linden Press", left, 300);
  field("Position", "Book designer", mid, 300);
  text("Monthly base pay before deductions (CAD)", left, 366, 13);
  if (monthly) {
    const size = Math.min(
      16,
      (incomeSpot.width * width - 12) / bold.widthOfTextAtSize(monthly, 1),
    );
    text(
      monthly,
      right - 6 - bold.widthOfTextAtSize(monthly, size),
      366,
      size,
      bold,
    );
  }
  rule(379, incomeSpot.x * width);

  section("Proposed lease term", 420);
  text(
    "Written notice must be received no less than 60 days before",
    left,
    459,
    14,
  );
  text("the end of the term.", left, 480, 14);

  section("Applicant declaration", 526);
  text(
    "I confirm that the information in this application is accurate.",
    left,
    560,
    13,
  );
  rule(633, left, 320);
  rule(633, 358, right);
  if (date) text(date, 362, 621, 13);
  text("Applicant signature", left, 652, 11, regular, secondary);
  text("Date", 358, 652, 11, regular, secondary);

  return pdf.save();
}
