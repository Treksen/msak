import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";

/** Everything the Leadership report PDF shows (built on the Reports page; no phone numbers). */
export type PdfReport = {
  made: Date;
  preparedBy: string;
  totals: { members: number; confirmed: number; waiting: number; students: number; alumni: number; new30: number };
  leaders: { national: number; regional: number; institutional: number };
  campusesWithMembers: number;
  months: { label: string; count: number }[];
  regions: {
    code: string;
    name: string;
    members: number;
    waiting: number;
    students: number;
    alumni: number;
    new30: number;
    campusesWithMembers: number;
    campusesTotal: number;
    noLeader: number;
    regionalLeaders: string[];
    campuses: { name: string; county: string; members: number; waiting: number; students: number; alumni: number; leaders: string[] }[];
  }[];
  noLeader: { name: string; county: string; assoc: string; members: number }[];
  ending: { name: string; level: string; position: string; where: string; ends: string; renewal: boolean }[];
  directory: { name: string; level: string; position: string; where: string; term: string }[];
};

// ---------------------------------------------------------------- page set-up (A4 portrait, points)
const W = 595.28;
const H = 841.89;
const M = 48; // side margin
const TOP = H - 64; // first line under the running header
const BOTTOM = 60; // above the footer
const NAVY = rgb(0x0b / 255, 0x1f / 255, 0x4d / 255);
const NAVY_SOFT = rgb(0x16 / 255, 0x30 / 255, 0x6e / 255);
const GOLD = rgb(0xc9 / 255, 0xa0 / 255, 0x4a / 255);
const GOLD_DARK = rgb(0x8a / 255, 0x6a / 255, 0x22 / 255);
const INK = rgb(0.13, 0.15, 0.2);
const MUTED = rgb(0.42, 0.45, 0.52);
const LINE = rgb(0.9, 0.88, 0.83);
const ZEBRA = rgb(0.973, 0.965, 0.94);
const WHITE = rgb(1, 1, 1);
/** body text: Times Roman, 12 pt */
const BODY = 12;

/** The standard PDF fonts only know Western characters: swap the common others, drop the rest. */
function clean(s: string): string {
  return s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/−/g, "-")
    .replace(/[^\n\x20-\x7E -ÿ–—•…·]/g, "");
}

type Fonts = { reg: PDFFont; bold: PDFFont; serif: PDFFont };

class Writer {
  page!: PDFPage;
  y = TOP;
  pages: PDFPage[] = [];
  doc: PDFDocument;
  f: Fonts;
  constructor(doc: PDFDocument, f: Fonts) {
    this.doc = doc;
    this.f = f;
  }

  newPage() {
    this.page = this.doc.addPage([W, H]);
    this.pages.push(this.page);
    this.y = TOP;
  }
  /** start a new page if fewer than `need` points are left */
  ensure(need: number) {
    if (this.y - need < BOTTOM) this.newPage();
  }
  text(s: string, x: number, y: number, size: number, font: PDFFont = this.f.reg, color = INK) {
    this.page.drawText(clean(s), { x, y, size, font, color });
  }
  width(s: string, size: number, font: PDFFont = this.f.reg) {
    return font.widthOfTextAtSize(clean(s), size);
  }
  /** split text into lines no wider than `max` */
  wrap(s: string, size: number, max: number, font: PDFFont = this.f.reg): string[] {
    const out: string[] = [];
    for (const para of clean(s).split("\n")) {
      let line = "";
      for (const word of para.split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(next, size) <= max) line = next;
        else {
          if (line) out.push(line);
          // a single word longer than the cell: cut it
          let w = word;
          while (font.widthOfTextAtSize(w, size) > max && w.length > 1) {
            let cut = w.length - 1;
            while (cut > 1 && font.widthOfTextAtSize(w.slice(0, cut), size) > max) cut--;
            out.push(w.slice(0, cut));
            w = w.slice(cut);
          }
          line = w;
        }
      }
      out.push(line);
    }
    return out;
  }
  paragraph(s: string, size = BODY, color = INK, font: PDFFont = this.f.reg, gap = 4) {
    const lines = this.wrap(s, size, W - 2 * M, font);
    for (const l of lines) {
      this.ensure(size + 4);
      this.text(l, M, this.y - size, size, font, color);
      this.y -= size + 4;
    }
    this.y -= gap;
  }
  heading(s: string, sub?: string) {
    this.ensure(60);
    this.y -= 6;
    this.text(s, M, this.y - 18, 18, this.f.serif, NAVY);
    this.y -= 26;
    this.page.drawRectangle({ x: M, y: this.y, width: 36, height: 2.5, color: GOLD });
    this.y -= 12;
    if (sub) this.paragraph(sub, BODY, MUTED);
  }
  subheading(s: string, right?: string) {
    this.ensure(46);
    this.y -= 4;
    this.text(s, M, this.y - 14, 14, this.f.bold, NAVY);
    if (right) this.text(right, W - M - this.width(right, BODY), this.y - 13, BODY, this.f.reg, MUTED);
    this.y -= 24;
  }

  /** A table with a navy header row that repeats on every page. Widths are fractions of the text width. */
  table(cols: { title: string; w: number; align?: "left" | "right" }[], rows: string[][], size = BODY) {
    const total = W - 2 * M;
    const widths = cols.map((c) => c.w * total);
    const pad = 5;
    const lineH = size + 2.5;
    const heads = cols.map((c, i) => this.wrap(c.title, size, widths[i] - 2 * pad, this.f.bold));
    const drawHeader = () => {
      const h = Math.max(...heads.map((l) => l.length)) * lineH + 2 * pad - 3;
      this.page.drawRectangle({ x: M, y: this.y - h, width: total, height: h, color: NAVY });
      let x = M;
      cols.forEach((c, i) => {
        heads[i].forEach((l, k) => {
          const tw = this.width(l, size, this.f.bold);
          const tx = c.align === "right" ? x + widths[i] - pad - tw : x + pad;
          this.text(l, tx, this.y - pad - size - k * lineH + 2, size, this.f.bold, WHITE);
        });
        x += widths[i];
      });
      this.y -= h;
    };
    this.ensure(lineH * 3 + 4 * pad);
    drawHeader();
    rows.forEach((row, r) => {
      const cells = row.map((v, i) => this.wrap(v, size, widths[i] - 2 * pad));
      const h = Math.max(...cells.map((c) => c.length)) * lineH + 2 * pad - 3;
      if (this.y - h < BOTTOM) {
        this.newPage();
        drawHeader();
      }
      if (r % 2 === 1) this.page.drawRectangle({ x: M, y: this.y - h, width: total, height: h, color: ZEBRA });
      let x = M;
      cells.forEach((lines, i) => {
        lines.forEach((l, k) => {
          const tw = this.width(l, size);
          const tx = cols[i].align === "right" ? x + widths[i] - pad - tw : x + pad;
          this.text(l, tx, this.y - pad - size - k * lineH + 1, size, this.f.reg, INK);
        });
        x += widths[i];
      });
      this.y -= h;
      this.page.drawLine({ start: { x: M, y: this.y }, end: { x: M + total, y: this.y }, thickness: 0.5, color: LINE });
    });
    this.y -= 14;
  }
}

const n = (v: number) => v.toLocaleString("en-KE");
const plural = (v: number, one: string, many: string) => `${n(v)} ${v === 1 ? one : many}`;

/** Build the Leadership report as a PDF file (bytes). */
export async function buildLeadershipPdf(r: PdfReport, crestPng?: ArrayBuffer | null): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle("MSAK Leadership Report");
  doc.setAuthor(clean(r.preparedBy));
  doc.setCreator("MSAK portal");
  doc.setCreationDate(r.made);
  const f: Fonts = {
    reg: await doc.embedFont(StandardFonts.TimesRoman),
    bold: await doc.embedFont(StandardFonts.TimesRomanBold),
    serif: await doc.embedFont(StandardFonts.TimesRomanBold),
  };
  let crest: PDFImage | null = null;
  try {
    if (crestPng) crest = await doc.embedPng(crestPng);
  } catch {
    crest = null;
  }
  const w = new Writer(doc, f);
  const dateText = r.made.toLocaleDateString("en-KE", { day: "numeric", month: "long", year: "numeric" });
  const timeText = r.made.toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" });
  const leadersTotal = r.leaders.national + r.leaders.regional + r.leaders.institutional;

  // ------------------------------------------------------------ 1. cover
  w.newPage();
  w.page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: NAVY });
  w.page.drawRectangle({ x: 0, y: H * 0.38, width: W, height: 3, color: GOLD });
  if (crest) {
    const size = 120;
    w.page.drawImage(crest, { x: (W - size) / 2, y: H - 250, width: size, height: size });
  }
  const centre = (s: string, y: number, size: number, font: PDFFont, color = WHITE) =>
    w.text(s, (W - w.width(s, size, font)) / 2, y, size, font, color);
  centre("MESSIANIC STUDENTS ASSOCIATION OF KENYA", H - 300, 11, f.bold, GOLD);
  centre("Leadership Report", H - 350, 38, f.serif);
  centre(dateText, H - 385, 14, f.reg, rgb(0.85, 0.87, 0.93));
  centre(`${plural(r.totals.members, "member", "members")}  ·  ${plural(leadersTotal, "serving leader", "serving leaders")}  ·  ${plural(r.campusesWithMembers, "campus", "campuses")}`, H * 0.38 - 40, 11, f.reg, rgb(0.85, 0.87, 0.93));
  centre(`Prepared by ${r.preparedBy} · ${dateText}, ${timeText}`, 70, BODY, f.reg, rgb(0.7, 0.74, 0.84));

  // ------------------------------------------------------------ 2. summary
  w.newPage();
  w.heading("Summary", "Members are everyone signed up except people a leader declined. Leaders count if approved and within their term.");
  const tiles: [string, string, string][] = [
    ["Members", n(r.totals.members), `${n(r.totals.confirmed)} confirmed · ${n(r.totals.waiting)} waiting`],
    ["Students / alumni", `${n(r.totals.students)} / ${n(r.totals.alumni)}`, `${n(r.totals.new30)} joined in the last 30 days`],
    ["Serving leaders", n(leadersTotal), `${r.leaders.national} national · ${r.leaders.regional} regional · ${r.leaders.institutional} campus`],
    ["Campuses with members", n(r.campusesWithMembers), `${n(r.noLeader.length)} without a campus leader`],
  ];
  const gap = 12;
  const tw = (W - 2 * M - gap) / 2;
  const th = 80;
  tiles.forEach(([label, value, note], i) => {
    const x = M + (i % 2) * (tw + gap);
    const y = w.y - Math.floor(i / 2) * (th + gap) - th;
    w.page.drawRectangle({ x, y, width: tw, height: th, borderColor: LINE, borderWidth: 1, color: WHITE });
    w.page.drawRectangle({ x, y: y + th - 3, width: tw, height: 3, color: GOLD });
    w.text(label, x + 14, y + th - 22, BODY, f.reg, MUTED);
    w.text(value, x + 14, y + th - 47, 24, f.serif, NAVY);
    w.text(note, x + 14, y + 11, BODY, f.reg, INK);
  });
  w.y -= 2 * th + gap + 26;

  w.subheading("Highlights");
  const biggest = [...r.regions].sort((a, b) => b.members - a.members)[0];
  const highlights = [
    r.campusesWithMembers > 0 &&
      `${n(r.noLeader.length)} of ${plural(r.campusesWithMembers, "campus", "campuses")} with members ${r.noLeader.length === 1 ? "has" : "have"} no campus leader.`,
    `${plural(r.totals.new30, "new member", "new members")} joined in the last 30 days.`,
    biggest && biggest.members > 0 && `${biggest.code} is the largest region, with ${plural(biggest.members, "member", "members")}.`,
    r.ending.length > 0
      ? `${plural(r.ending.length, "leader's term ends", "leaders' terms end")} in the next 60 days.`
      : "No leader's term ends in the next 60 days.",
    r.totals.waiting > 0 && `${plural(r.totals.waiting, "member is", "members are")} waiting for a leader to confirm them.`,
  ].filter(Boolean) as string[];
  for (const h of highlights) {
    w.ensure(18);
    w.page.drawCircle({ x: M + 4, y: w.y - 8, size: 2.5, color: GOLD });
    const lines = w.wrap(h, BODY, W - 2 * M - 16);
    lines.forEach((l) => {
      w.text(l, M + 14, w.y - BODY, BODY);
      w.y -= 16;
    });
    w.y -= 3;
  }

  // ------------------------------------------------------------ 3. growth
  w.y -= 10;
  w.subheading("New members per month", `${plural(r.months.reduce((a, m) => a + m.count, 0), "member", "members")} in 12 months`);
  {
    const chartH = 150;
    w.ensure(chartH + 40);
    const max = Math.max(1, ...r.months.map((m) => m.count));
    const slot = (W - 2 * M) / r.months.length;
    const base = w.y - chartH;
    for (let g = 0; g <= 4; g++) {
      const gy = base + (chartH - 16) * (g / 4);
      w.page.drawLine({ start: { x: M, y: gy }, end: { x: W - M, y: gy }, thickness: g === 0 ? 0.8 : 0.4, color: LINE });
    }
    r.months.forEach((m, i) => {
      const bh = (m.count / max) * (chartH - 16);
      const x = M + i * slot + slot * 0.2;
      if (m.count > 0) {
        w.page.drawRectangle({ x, y: base, width: slot * 0.6, height: Math.max(bh, 1.5), color: NAVY_SOFT });
        const v = String(m.count);
        w.text(v, x + (slot * 0.6 - w.width(v, 8)) / 2, base + bh + 3, 8, f.reg, INK);
      }
      w.text(m.label, M + i * slot + (slot - w.width(m.label, 7.5)) / 2, base - 12, 7.5, f.reg, MUTED);
    });
    w.y = base - 30;
  }

  // ------------------------------------------------------------ 4. regions
  w.newPage();
  w.heading("Regions", "Members and campus leadership in each association.");
  w.table(
    [
      { title: "Region", w: 0.14 },
      { title: "Members", w: 0.13, align: "right" },
      { title: "Alumni", w: 0.11, align: "right" },
      { title: "Campuses", w: 0.14, align: "right" },
      { title: "No leader", w: 0.13, align: "right" },
      { title: "Regional leaders", w: 0.35 },
    ],
    r.regions.map((g) => [
      g.code,
      n(g.members),
      n(g.alumni),
      `${g.campusesWithMembers} / ${g.campusesTotal}`,
      n(g.noLeader),
      g.regionalLeaders.join("\n") || "None",
    ]),
  );
  w.paragraph("Campuses: those with members / all campuses in the directory for that region.", BODY, MUTED);

  // ------------------------------------------------------------ 5. campus detail
  w.newPage();
  w.heading("Campus detail", "Every campus with members, by region, with its current campus leaders.");
  for (const g of r.regions) {
    const list = g.campuses.filter((c) => c.members > 0);
    if (list.length === 0) continue;
    w.subheading(`${g.code} · ${g.name}`, `${plural(g.members, "member", "members")} · ${plural(list.length, "campus", "campuses")}`);
    w.table(
      [
        { title: "Campus", w: 0.4 },
        { title: "Members", w: 0.13, align: "right" },
        { title: "Alumni", w: 0.11, align: "right" },
        { title: "Campus leaders", w: 0.36 },
      ],
      list.map((c) => [`${c.name}${c.county ? `\n${c.county} County` : ""}`, n(c.members), n(c.alumni), c.leaders.join("\n") || "No leader"]),
    );
  }

  // ------------------------------------------------------------ 6. gaps
  w.newPage();
  w.heading("Campuses without a campus leader", "Campuses that have members but no approved, current campus leader, largest first.");
  if (r.noLeader.length === 0) w.paragraph("Every campus with members has a campus leader.");
  else
    w.table(
      [
        { title: "Campus", w: 0.5 },
        { title: "County", w: 0.19 },
        { title: "Region", w: 0.16 },
        { title: "Members", w: 0.15, align: "right" },
      ],
      r.noLeader.map((c) => [c.name, c.county, c.assoc, n(c.members)]),
    );

  // ------------------------------------------------------------ 7. changeover
  w.y -= 8;
  w.heading("Terms ending in the next 60 days", "These leaders need a renewal, or a new leader, at the changeover.");
  if (r.ending.length === 0) w.paragraph("No leader's term ends in the next 60 days.");
  else
    w.table(
      [
        { title: "Name", w: 0.24 },
        { title: "Level", w: 0.12 },
        { title: "Position", w: 0.19 },
        { title: "Where", w: 0.17 },
        { title: "Term ends", w: 0.15 },
        { title: "Renewal", w: 0.13 },
      ],
      r.ending.map((e) => [e.name, e.level, e.position, e.where, e.ends, e.renewal ? "Asked" : "Not yet"]),
    );

  // ------------------------------------------------------------ 8. directory
  w.newPage();
  w.heading("Leaders directory", `${plural(r.directory.length, "serving leader", "serving leaders")}, national first. No contact details are printed.`);
  w.table(
    [
      { title: "Name", w: 0.27 },
      { title: "Level", w: 0.12 },
      { title: "Position", w: 0.21 },
      { title: "Where", w: 0.24 },
      { title: "Term", w: 0.16 },
    ],
    r.directory.map((d) => [d.name, d.level, d.position, d.where, d.term]),
  );

  // ------------------------------------------------------------ running header and footer (not on the cover)
  const total = w.pages.length;
  w.pages.forEach((p, i) => {
    if (i === 0) return;
    p.drawText("MSAK Leadership Report", { x: M, y: H - 36, size: 10, font: f.bold, color: NAVY });
    const d = clean(dateText);
    p.drawText(d, { x: W - M - f.reg.widthOfTextAtSize(d, 10), y: H - 36, size: 10, font: f.reg, color: MUTED });
    p.drawLine({ start: { x: M, y: H - 44 }, end: { x: W - M, y: H - 44 }, thickness: 0.6, color: GOLD });
    p.drawLine({ start: { x: M, y: 40 }, end: { x: W - M, y: 40 }, thickness: 0.4, color: LINE });
    p.drawText("For MSAK leadership use", { x: M, y: 26, size: 8, font: f.reg, color: MUTED });
    const pg = `Page ${i + 1} of ${total}`;
    p.drawText(pg, { x: W - M - f.reg.widthOfTextAtSize(pg, 8), y: 26, size: 8, font: f.reg, color: GOLD_DARK });
  });

  return doc.save();
}
