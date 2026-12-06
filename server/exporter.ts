import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  SectionType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  convertInchesToTwip,
} from 'docx';
import PDFDocument from 'pdfkit';
import type { PaperFigure, ResearchPaper } from '../src/types/paper.ts';

function getActiveText(p: ResearchPaper['paragraphs'][number]): string {
  if (p.status === 'accepted' || p.status === 'manual') {
    return p.editedText;
  }
  return p.originalText;
}

function decodeValidatedImage(fig: PaperFigure): { buf: Buffer; type: 'png' | 'jpg' } | null {
  const match = fig.dataUrl.match(/^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length === 0 || buf.length > 4 * 1024 * 1024) return null;
  return { buf, type: match[1] === 'image/png' ? 'png' : 'jpg' };
}

function safePdfText(input: string): string {
  // PDFKit's built-in Times-Roman uses WinAnsi; replace common math/typographic glyphs safely so no boxes render
  return input
    .replace(/\u2014/g, ' -- ')
    .replace(/\u2013/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u2248/g, '~=')
    .replace(/\u2260/g, '!=')
    .replace(/\u00B1/g, '+/-')
    .replace(/\u00D7/g, 'x')
    .replace(/\u2211/g, 'SUM')
    .replace(/\u222B/g, 'INT')
    .replace(/\u221A/g, 'sqrt')
    .replace(/\u03B1/g, 'alpha')
    .replace(/\u03B2/g, 'beta')
    .replace(/\u03B3/g, 'gamma')
    .replace(/\u03B4/g, 'delta')
    .replace(/\u03B5/g, 'epsilon')
    .replace(/\u03B8/g, 'theta')
    .replace(/\u03BB/g, 'lambda')
    .replace(/\u03BC/g, 'mu')
    .replace(/\u03C3/g, 'sigma')
    .replace(/\u03C0/g, 'pi')
    .replace(/\u03C9/g, 'omega')
    .replace(/\u2192/g, '->')
    .replace(/\u2022/g, '*')
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, '');
}

export async function buildDocxBuffer(
  paper: ResearchPaper,
  options?: { layoutOverride?: 'ieee-two-column' | 'single-column' }
): Promise<Buffer> {
  const s = paper.ieeeSettings;
  const useTwoCol =
    options?.layoutOverride === 'single-column'
      ? false
      : options?.layoutOverride === 'ieee-two-column'
      ? true
      : s.twoColumn;

  const isLetter = s.paperSize === 'letter';
  const pageSize = isLetter
    ? { width: convertInchesToTwip(8.5), height: convertInchesToTwip(11) }
    : { width: convertInchesToTwip(8.27), height: convertInchesToTwip(11.69) };

  const margins = isLetter
    ? {
        top: convertInchesToTwip(0.75),
        bottom: convertInchesToTwip(1.0),
        left: convertInchesToTwip(0.625),
        right: convertInchesToTwip(0.625),
      }
    : {
        top: convertInchesToTwip(0.75),
        bottom: convertInchesToTwip(1.69),
        left: convertInchesToTwip(0.56),
        right: convertInchesToTwip(0.56),
      };

  const bodyFontHalfPt = s.fontSizePt * 2; // 20 = 10pt, 18 = 9pt
  const FONT = 'Times New Roman';

  // Top full-width header block (Title, Authors, Affiliation, Email)
  const titleChildren: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 180 },
      children: [
        new TextRun({
          text: paper.title,
          font: FONT,
          size: 48, // 24 pt
          bold: false,
          color: '000000',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: paper.authors,
          font: FONT,
          size: 22, // 11 pt
          color: '000000',
        }),
      ],
    }),
  ];

  if (paper.affiliation?.trim()) {
    titleChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: paper.affiliation,
            font: FONT,
            size: 18, // 9 pt
            italics: true,
            color: '222222',
          }),
        ],
      })
    );
  }

  if (paper.authorEmail?.trim()) {
    titleChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 220 },
        children: [
          new TextRun({
            text: paper.authorEmail,
            font: FONT,
            size: 18,
            color: '222222',
          }),
        ],
      })
    );
  }

  // Body content (goes into 2-column continuous section if IEEE 2-column is enabled)
  const bodyChildren: Array<Paragraph | Table> = [];

  if (paper.abstractText?.trim()) {
    const abstractPara = paper.paragraphs.find((p) => {
      const sec = paper.sections.find((x) => x.id === p.sectionId);
      return sec?.kind === 'abstract';
    });
    const absText = abstractPara ? getActiveText(abstractPara) : paper.abstractText;

    bodyChildren.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 120, line: 240 },
        children: [
          new TextRun({
            text: 'Abstract—',
            font: FONT,
            size: 18, // 9 pt
            bold: true,
            italics: true,
          }),
          new TextRun({
            text: absText,
            font: FONT,
            size: 18,
            bold: true,
          }),
        ],
      })
    );
  }

  if (paper.keywords.length > 0) {
    bodyChildren.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { after: 180, line: 240 },
        children: [
          new TextRun({
            text: 'Index Terms—',
            font: FONT,
            size: 18,
            bold: true,
            italics: true,
          }),
          new TextRun({
            text: `${paper.keywords.join(', ')}.`,
            font: FONT,
            size: 18,
            bold: true,
          }),
        ],
      })
    );
  }

  // Render body & conclusion sections
  for (const sec of paper.sections) {
    if (sec.kind === 'abstract' || sec.kind === 'keywords' || sec.kind === 'references') {
      continue;
    }

    const headingText = s.romanHeadings ? sec.ieeeHeading : sec.heading;
    const isLevel1 = sec.level === 1;

    bodyChildren.push(
      new Paragraph({
        alignment: isLevel1 ? AlignmentType.CENTER : AlignmentType.LEFT,
        keepNext: s.preventOrphanHeadings,
        spacing: { before: isLevel1 ? 200 : 140, after: 80 },
        children: [
          new TextRun({
            text: headingText,
            font: FONT,
            size: bodyFontHalfPt,
            bold: isLevel1,
            italics: !isLevel1,
            smallCaps: isLevel1 && s.romanHeadings,
          }),
        ],
      })
    );

    const secParas = paper.paragraphs.filter((p) => p.sectionId === sec.id);
    for (const p of secParas) {
      const txt = getActiveText(p);
      if (!txt.trim()) continue;
      bodyChildren.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { firstLine: convertInchesToTwip(0.18) },
          spacing: { after: 80, line: 240 },
          children: [
            new TextRun({
              text: txt,
              font: FONT,
              size: bodyFontHalfPt,
            }),
          ],
        })
      );
    }

    // Equations linked to this section (only Word-extracted standalone equations so we don't duplicate inline)
    const secEqs = paper.equations.filter(
      (e) => e.sectionId === sec.id && e.source === 'extracted'
    );
    for (const eq of secEqs) {
      bodyChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 100, after: 100 },
          children: [
            new TextRun({
              text: `${eq.expression}      (${eq.number})`,
              font: FONT,
              size: bodyFontHalfPt,
              italics: true,
            }),
          ],
        })
      );
    }

    // Tables anchored to this section (Caption ABOVE per IEEE spec)
    const secTables = paper.tables.filter((t) => t.sectionId === sec.id);
    for (const tbl of secTables) {
      bodyChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          keepNext: s.keepCaptionsAttached,
          spacing: { before: 160, after: 40 },
          children: [
            new TextRun({
              text: s.standardCaptions ? tbl.label.toUpperCase() : tbl.label,
              font: FONT,
              size: 16, // 8 pt
              bold: true,
            }),
          ],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          keepNext: s.keepCaptionsAttached,
          spacing: { after: 80 },
          children: [
            new TextRun({
              text: s.standardCaptions ? tbl.caption.toUpperCase() : tbl.caption,
              font: FONT,
              size: 16,
              smallCaps: s.standardCaptions,
            }),
          ],
        })
      );

      const borderSpec = {
        style: BorderStyle.SINGLE,
        size: 4,
        color: '333333',
      };
      const noneBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };

      const headerRow = new TableRow({
        cantSplit: s.avoidSplitTables,
        tableHeader: true,
        children: tbl.headers.map(
          (h) =>
            new TableCell({
              borders: {
                top: borderSpec,
                bottom: borderSpec,
                left: noneBorder,
                right: noneBorder,
              },
              margins: { top: 60, bottom: 60, left: 60, right: 60 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({
                      text: h,
                      font: FONT,
                      size: 16,
                      bold: true,
                    }),
                  ],
                }),
              ],
            })
        ),
      });

      const dataRows = tbl.rows.map(
        (r, rIdx) =>
          new TableRow({
            cantSplit: s.avoidSplitTables,
            children: r.map(
              (cellText) =>
                new TableCell({
                  borders: {
                    top: noneBorder,
                    bottom: rIdx === tbl.rows.length - 1 ? borderSpec : noneBorder,
                    left: noneBorder,
                    right: noneBorder,
                  },
                  margins: { top: 45, bottom: 45, left: 60, right: 60 },
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.LEFT,
                      children: [
                        new TextRun({
                          text: cellText,
                          font: FONT,
                          size: 16,
                        }),
                      ],
                    }),
                  ],
                })
            ),
          })
      );

      bodyChildren.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [headerRow, ...dataRows],
        }),
        new Paragraph({ spacing: { after: 120 }, children: [] })
      );
    }

    // Figures anchored to this section (Caption BELOW per IEEE spec)
    const secFigs = paper.figures.filter((f) => f.sectionId === sec.id);
    for (const fig of secFigs) {
      const decoded = decodeValidatedImage(fig);
      if (decoded) {
        const targetWidth = useTwoCol ? 285 : 460;
        const targetHeight = Math.round(targetWidth * 0.65);
        bodyChildren.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: s.keepCaptionsAttached,
            spacing: { before: 140, after: 60 },
            children: [
              new ImageRun({
                data: decoded.buf,
                type: decoded.type,
                transformation: {
                  width: targetWidth,
                  height: targetHeight,
                },
              }),
            ],
          })
        );
      } else {
        bodyChildren.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            keepNext: s.keepCaptionsAttached,
            spacing: { before: 120, after: 40 },
            children: [
              new TextRun({
                text: `[${fig.label}: Attach PNG/JPG image — WebP images should be converted to PNG/JPG for Word compatibility]`,
                font: FONT,
                size: 16,
                italics: true,
                color: '555555',
              }),
            ],
          })
        );
      }

      bodyChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 140 },
          children: [
            new TextRun({
              text: `${fig.label}. `,
              font: FONT,
              size: 16, // 8 pt
              bold: false,
            }),
            new TextRun({
              text: fig.caption,
              font: FONT,
              size: 16,
            }),
          ],
        })
      );
    }
  }

  // References section
  if (paper.references.length > 0) {
    bodyChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        keepNext: s.preventOrphanHeadings,
        spacing: { before: 220, after: 100 },
        children: [
          new TextRun({
            text: 'REFERENCES',
            font: FONT,
            size: bodyFontHalfPt,
            bold: true,
            smallCaps: true,
          }),
        ],
      })
    );

    paper.references.forEach((ref, idx) => {
      bodyChildren.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: s.hangingReferences
            ? { left: convertInchesToTwip(0.28), hanging: convertInchesToTwip(0.28) }
            : undefined,
          spacing: { after: 60, line: 210 },
          children: [
            new TextRun({
              text: `[${idx + 1}]\t${ref}`,
              font: FONT,
              size: 16, // 8 pt IEEE references
            }),
          ],
        })
      );
    });
  }

  const doc = new Document({
    creator: 'EDITIKIT Academic Assistant',
    title: paper.title,
    description: 'Formatted using EDITIKIT (Research Refined. Meaning Preserved.)',
    sections: [
      {
        properties: {
          page: { size: pageSize, margin: margins },
        },
        children: titleChildren,
      },
      {
        properties: {
          type: SectionType.CONTINUOUS,
          page: { size: pageSize, margin: margins },
          column: useTwoCol
            ? {
                count: 2,
                space: convertInchesToTwip(0.25),
                equalWidth: true,
              }
            : { count: 1 },
        },
        children: bodyChildren,
      },
    ],
  });

  return Buffer.from(await Packer.toBuffer(doc));
}

export async function buildPdfBuffer(paper: ResearchPaper): Promise<Buffer> {
  const s = paper.ieeeSettings;
  const isLetter = s.paperSize === 'letter';
  const pageWidth = isLetter ? 612 : 595.28;
  const pageHeight = isLetter ? 792 : 841.89;
  const marginTop = 54; // 0.75 in
  const marginBottom = isLetter ? 66 : 96;
  const marginX = isLetter ? 45 : 40.5;
  const gutter = 18; // 0.25 in
  const contentWidth = pageWidth - marginX * 2;
  const useTwoCol = s.twoColumn;
  const colWidth = useTwoCol ? (contentWidth - gutter) / 2 : contentWidth;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: isLetter ? 'LETTER' : 'A4',
      margin: 0,
      info: {
        Title: safePdfText(paper.title),
        Author: safePdfText(paper.authors),
        Creator: 'EDITIKIT Academic Assistant',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Draw Page 1 Full-Width Title & Author Block
    let y = marginTop;
    doc
      .font('Times-Roman')
      .fontSize(22)
      .fillColor('#000000')
      .text(safePdfText(paper.title), marginX, y, {
        width: contentWidth,
        align: 'center',
      });
    y = doc.y + 10;

    doc
      .font('Times-Roman')
      .fontSize(10.5)
      .text(safePdfText(paper.authors), marginX, y, {
        width: contentWidth,
        align: 'center',
      });
    y = doc.y + 3;

    if (paper.affiliation?.trim()) {
      doc
        .font('Times-Italic')
        .fontSize(9)
        .fillColor('#222222')
        .text(safePdfText(paper.affiliation), marginX, y, {
          width: contentWidth,
          align: 'center',
        });
      y = doc.y + 2;
    }

    if (paper.authorEmail?.trim()) {
      doc
        .font('Times-Roman')
        .fontSize(8.5)
        .text(safePdfText(paper.authorEmail), marginX, y, {
          width: contentWidth,
          align: 'center',
        });
      y = doc.y + 4;
    }

    y += 14;
    const firstPageColTop = y;
    let currentCol = 0; // 0 = left, 1 = right
    let currentPageNum = 1;

    const getColX = () => marginX + (useTwoCol && currentCol === 1 ? colWidth + gutter : 0);
    const maxY = pageHeight - marginBottom;

    const drawPageFooter = (pNum: number) => {
      doc
        .font('Times-Roman')
        .fontSize(8)
        .fillColor('#666666')
        .text(String(pNum), 0, pageHeight - 36, {
          width: pageWidth,
          align: 'center',
        });
      doc.fillColor('#000000');
    };

    drawPageFooter(1);

    const advanceColumnOrPage = () => {
      if (useTwoCol && currentCol === 0) {
        currentCol = 1;
        y = currentPageNum === 1 ? firstPageColTop : marginTop;
      } else {
        doc.addPage({ size: isLetter ? 'LETTER' : 'A4', margin: 0 });
        currentPageNum++;
        drawPageFooter(currentPageNum);
        currentCol = 0;
        y = marginTop;
      }
    };

    const ensureSpace = (needed: number) => {
      if (y + needed > maxY) {
        advanceColumnOrPage();
      }
    };

    const writeWrappedText = (
      text: string,
      opts: {
        font: string;
        size: number;
        align?: 'left' | 'center' | 'justify';
        indent?: number;
        spaceAfter?: number;
        lineGap?: number;
        color?: string;
      }
    ) => {
      const cleaned = safePdfText(text);
      if (!cleaned.trim()) return;
      doc.font(opts.font).fontSize(opts.size).fillColor(opts.color ?? '#000000');
      const totalH = doc.heightOfString(cleaned, {
        width: colWidth,
        align: opts.align ?? 'justify',
        indent: opts.indent ?? 0,
        lineGap: opts.lineGap ?? 1.5,
      });

      if (y + totalH <= maxY) {
        doc.text(cleaned, getColX(), y, {
          width: colWidth,
          align: opts.align ?? 'justify',
          indent: opts.indent ?? 0,
          lineGap: opts.lineGap ?? 1.5,
        });
        y = doc.y + (opts.spaceAfter ?? 5);
        return;
      }

      // Split long paragraph across columns cleanly by sentences/words
      const words = cleaned.split(/\s+/);
      let chunk = '';
      let isFirstChunk = true;
      for (const word of words) {
        const candidate = chunk ? `${chunk} ${word}` : word;
        const h = doc.heightOfString(candidate, {
          width: colWidth,
          align: opts.align ?? 'justify',
          indent: isFirstChunk ? (opts.indent ?? 0) : 0,
          lineGap: opts.lineGap ?? 1.5,
        });
        if (y + h > maxY && chunk) {
          doc.text(chunk, getColX(), y, {
            width: colWidth,
            align: opts.align ?? 'justify',
            indent: isFirstChunk ? (opts.indent ?? 0) : 0,
            lineGap: opts.lineGap ?? 1.5,
          });
          advanceColumnOrPage();
          chunk = word;
          isFirstChunk = false;
        } else {
          chunk = candidate;
        }
      }
      if (chunk) {
        ensureSpace(opts.size + 4);
        doc.text(chunk, getColX(), y, {
          width: colWidth,
          align: opts.align ?? 'justify',
          indent: isFirstChunk ? (opts.indent ?? 0) : 0,
          lineGap: opts.lineGap ?? 1.5,
        });
        y = doc.y + (opts.spaceAfter ?? 5);
      }
    };

    const bodySize = s.fontSizePt === 9 ? 9 : 9.5;

    // Abstract
    if (paper.abstractText?.trim()) {
      const abstractPara = paper.paragraphs.find((p) => {
        const sec = paper.sections.find((x) => x.id === p.sectionId);
        return sec?.kind === 'abstract';
      });
      const absText = abstractPara ? getActiveText(abstractPara) : paper.abstractText;
      writeWrappedText(`Abstract -- ${absText}`, {
        font: 'Times-Bold',
        size: 8.5,
        align: 'justify',
        spaceAfter: 6,
        lineGap: 1.4,
      });
    }

    // Index Terms
    if (paper.keywords.length > 0) {
      writeWrappedText(`Index Terms -- ${paper.keywords.join(', ')}.`, {
        font: 'Times-BoldItalic',
        size: 8.5,
        align: 'justify',
        spaceAfter: 10,
        lineGap: 1.4,
      });
    }

    // Sections
    for (const sec of paper.sections) {
      if (sec.kind === 'abstract' || sec.kind === 'keywords' || sec.kind === 'references') {
        continue;
      }
      const isLevel1 = sec.level === 1;
      const heading = safePdfText(s.romanHeadings ? sec.ieeeHeading : sec.heading);

      // Orphan-heading guard: ensure room for heading + at least 3 lines of prose
      ensureSpace(s.preventOrphanHeadings ? 54 : 20);
      y += isLevel1 ? 8 : 5;
      doc
        .font(isLevel1 ? 'Times-Bold' : 'Times-Italic')
        .fontSize(isLevel1 ? 9.5 : 9.5)
        .fillColor('#000000')
        .text(heading, getColX(), y, {
          width: colWidth,
          align: isLevel1 ? 'center' : 'left',
        });
      y = doc.y + 4;

      const secParas = paper.paragraphs.filter((p) => p.sectionId === sec.id);
      for (const p of secParas) {
        writeWrappedText(getActiveText(p), {
          font: 'Times-Roman',
          size: bodySize,
          align: 'justify',
          indent: 12,
          spaceAfter: 4.5,
          lineGap: 1.5,
        });
      }

      // Extracted standalone equations
      const secEqs = paper.equations.filter(
        (e) => e.sectionId === sec.id && e.source === 'extracted'
      );
      for (const eq of secEqs) {
        ensureSpace(24);
        const eqText = safePdfText(`${eq.expression}   (${eq.number})`);
        doc
          .font('Times-Italic')
          .fontSize(bodySize)
          .text(eqText, getColX(), y + 3, { width: colWidth, align: 'center' });
        y = doc.y + 6;
      }

      // Tables (caption above, kept intact if small)
      const secTables = paper.tables.filter((t) => t.sectionId === sec.id);
      for (const tbl of secTables) {
        const estRowH = 14;
        const estHeight = 32 + (tbl.rows.length + 1) * estRowH;
        if (estHeight < maxY - marginTop) {
          ensureSpace(estHeight);
        } else {
          ensureSpace(64);
        }
        const cx = getColX();
        y += 6;
        doc.font('Times-Bold').fontSize(7.5).text(safePdfText(tbl.label.toUpperCase()), cx, y, {
          width: colWidth,
          align: 'center',
        });
        y = doc.y + 1;
        doc.font('Times-Roman').fontSize(7.5).text(safePdfText(tbl.caption.toUpperCase()), cx, y, {
          width: colWidth,
          align: 'center',
        });
        y = doc.y + 4;

        const cols = Math.max(1, tbl.headers.length);
        const cellW = colWidth / cols;
        // Top rule
        doc.moveTo(cx, y).lineTo(cx + colWidth, y).lineWidth(0.75).stroke('#111111');
        y += 3;

        // Header row
        let rowMaxY = y;
        tbl.headers.forEach((h, i) => {
          doc.font('Times-Bold').fontSize(7).text(safePdfText(h), cx + i * cellW + 2, y, {
            width: cellW - 4,
            align: 'left',
          });
          if (doc.y > rowMaxY) rowMaxY = doc.y;
        });
        y = rowMaxY + 2;
        doc.moveTo(cx, y).lineTo(cx + colWidth, y).lineWidth(0.5).stroke('#333333');
        y += 3;

        for (const row of tbl.rows) {
          if (y + 16 > maxY) {
            advanceColumnOrPage();
          }
          const rx = getColX();
          let rMaxY = y;
          row.forEach((cell, i) => {
            doc.font('Times-Roman').fontSize(6.8).text(safePdfText(cell), rx + i * cellW + 2, y, {
              width: cellW - 4,
              align: 'left',
            });
            if (doc.y > rMaxY) rMaxY = doc.y;
          });
          y = rMaxY + 2;
        }
        doc.moveTo(getColX(), y).lineTo(getColX() + colWidth, y).lineWidth(0.75).stroke('#111111');
        y += 10;
      }

      // Figures (kept together with caption below)
      const secFigs = paper.figures.filter((f) => f.sectionId === sec.id);
      for (const fig of secFigs) {
        const decoded = decodeValidatedImage(fig);
        const captionStr = safePdfText(`${fig.label}. ${fig.caption}`);
        doc.font('Times-Roman').fontSize(7.5);
        const capH = doc.heightOfString(captionStr, { width: colWidth, align: 'center' });
        const imgBoxH = decoded ? 128 : 28;
        ensureSpace(imgBoxH + capH + 18);

        const fx = getColX();
        y += 6;
        if (decoded) {
          try {
            doc.image(decoded.buf, fx + 6, y, {
              fit: [colWidth - 12, imgBoxH],
              align: 'center',
              valign: 'center',
            });
            y += imgBoxH + 4;
          } catch {
            doc
              .font('Times-Italic')
              .fontSize(7.5)
              .fillColor('#555555')
              .text(`[${fig.label}: Unable to embed image format]`, fx, y, {
                width: colWidth,
                align: 'center',
              });
            y = doc.y + 4;
          }
        } else {
          doc
            .font('Times-Italic')
            .fontSize(7.5)
            .fillColor('#555555')
            .text(`[${fig.label}: Convert WebP to PNG/JPG for PDF embedding]`, fx, y, {
              width: colWidth,
              align: 'center',
            });
          y = doc.y + 4;
        }

        doc
          .font('Times-Roman')
          .fontSize(7.5)
          .fillColor('#111111')
          .text(captionStr, fx, y, { width: colWidth, align: 'center' });
        y = doc.y + 10;
      }
    }

    // References
    if (paper.references.length > 0) {
      ensureSpace(44);
      y += 10;
      doc.font('Times-Bold').fontSize(9.5).fillColor('#000000').text('REFERENCES', getColX(), y, {
        width: colWidth,
        align: 'center',
      });
      y = doc.y + 5;

      paper.references.forEach((ref, idx) => {
        writeWrappedText(`[${idx + 1}] ${ref}`, {
          font: 'Times-Roman',
          size: 7.8,
          align: 'justify',
          spaceAfter: 3.5,
          lineGap: 1.2,
        });
      });
    }

    doc.end();
  });
}

export async function buildReportPdfBuffer(paper: ResearchPaper): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 48,
      info: {
        Title: `EDITIKIT Report - ${safePdfText(paper.title)}`,
        Creator: 'EDITIKIT Academic Assistant',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header band in EDITIKIT brand colors
    doc.rect(0, 0, doc.page.width, 96).fill('#2476A8');
    doc.rect(0, 92, doc.page.width, 4).fill('#FFD166');
    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(20)
      .text('EDITIKIT', 48, 28);
    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#BFE7FF')
      .text('Research Refined. Meaning Preserved.  |  Analysis & Integrity Report', 48, 54);
    doc
      .fontSize(9)
      .fillColor('#FFFFFF')
      .text(`Generated: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, 48, 70);

    doc.y = 118;
    doc.fillColor('#183247').font('Helvetica-Bold').fontSize(14).text(safePdfText(paper.title));
    doc
      .moveDown(0.3)
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor('#4E6A80')
      .text(
        safePdfText(
          `File: ${paper.fileName}  |  Pages: ${paper.pageCount}  |  Words: ${paper.wordCount.toLocaleString()}  |  Figures: ${paper.figures.length}  |  Tables: ${paper.tables.length}  |  References: ${paper.references.length}`
        )
      );

    doc.moveDown(1);

    if (paper.analysis) {
      const a = paper.analysis;
      doc.font('Helvetica-Bold').fontSize(12).fillColor('#2476A8').text('1. Paper Analysis Summary');
      doc.moveDown(0.3);
      doc.font('Helvetica').fontSize(10).fillColor('#183247').text(safePdfText(a.summary));
      doc.moveDown(0.6);

      const scoreLines = [
        `Overall Readiness: ${a.scores.overall} / 100`,
        `Clarity & Academic Tone: ${a.scores.clarityAndTone} / 100`,
        `Grammar & Sentence Flow: ${a.scores.grammarAndFlow} / 100`,
        `Structure & Citations: ${a.scores.structureAndCitations} / 100`,
        `IEEE Formatting Readiness: ${a.scores.ieeeReadiness} / 100`,
      ];
      doc.font('Helvetica-Bold').fontSize(9.5).fillColor('#183247');
      for (const line of scoreLines) {
        doc.text(`  - ${line}`);
      }
      doc.moveDown(0.8);

      doc.font('Helvetica-Bold').fontSize(11).fillColor('#2476A8').text('Detected Writing & Formatting Observations');
      doc.moveDown(0.3);
      for (const issue of a.issues.slice(0, 20)) {
        const tag = issue.severity === 'issue' ? '[NEEDS FIX]' : issue.severity === 'caution' ? '[CAUTION]' : '[GOOD]';
        doc
          .font('Helvetica-Bold')
          .fontSize(9.5)
          .fillColor(issue.severity === 'issue' ? '#DC2626' : issue.severity === 'caution' ? '#B45309' : '#16A34A')
          .text(safePdfText(`${tag} ${issue.title} (${issue.location})`));
        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor('#183247')
          .text(safePdfText(issue.explanation));
        doc
          .font('Helvetica-Oblique')
          .fontSize(8.5)
          .fillColor('#4E6A80')
          .text(safePdfText(`Suggestion: ${issue.suggestion}`));
        doc.moveDown(0.4);
      }

      doc.moveDown(0.5);
      doc.font('Helvetica-Bold').fontSize(11).fillColor('#2476A8').text('AI-like Writing Style Indicators');
      doc
        .font('Helvetica-Oblique')
        .fontSize(8.5)
        .fillColor('#4E6A80')
        .text(safePdfText(a.aiDisclaimer));
      doc.moveDown(0.3);
      if (a.aiStyleIndicators.length === 0) {
        doc.font('Helvetica').fontSize(9).fillColor('#183247').text('No notable generic or repetitive style patterns flagged.');
      } else {
        for (const ind of a.aiStyleIndicators) {
          doc
            .font('Helvetica-Bold')
            .fontSize(9)
            .fillColor('#183247')
            .text(safePdfText(`- ${ind.patternType} (${ind.location}): ${ind.explanation}`));
          doc
            .font('Helvetica-Oblique')
            .fontSize(8.5)
            .fillColor('#4E6A80')
            .text(safePdfText(`  Tip: ${ind.tip}`));
        }
      }
    } else {
      doc.font('Helvetica').fontSize(10).fillColor('#4E6A80').text('Paper analysis has not been run yet.');
    }

    doc.moveDown(1);

    if (paper.integrity) {
      const ig = paper.integrity;
      doc.font('Helvetica-Bold').fontSize(12).fillColor('#2476A8').text('2. Content Preservation Report');
      doc.moveDown(0.3);
      doc.font('Helvetica').fontSize(10).fillColor('#183247').text(safePdfText(ig.headline));
      doc.moveDown(0.4);

      for (const row of ig.checks) {
        const badge = row.status === 'preserved' ? '[PRESERVED]' : row.status === 'review' ? '[REVIEW]' : '[CHANGED]';
        doc
          .font('Helvetica-Bold')
          .fontSize(9)
          .fillColor(row.status === 'preserved' ? '#16A34A' : row.status === 'review' ? '#B45309' : '#DC2626')
          .text(safePdfText(`${badge} ${row.label}: ${row.originalMetric} -> ${row.editedMetric}`));
        doc
          .font('Helvetica')
          .fontSize(8.5)
          .fillColor('#4E6A80')
          .text(safePdfText(`  ${row.detail}`));
      }
    }

    doc.moveDown(1);
    doc
      .font('Helvetica-Oblique')
      .fontSize(8)
      .fillColor('#4E6A80')
      .text(
        'Academic Responsibility Notice: EDITIKIT improves language clarity, readability, and formatting layout. It is not officially affiliated with or certified by IEEE, does not promise plagiarism removal or guaranteed acceptance, and does not produce AI-authorship scores. Always verify citations, figures, and final formatting against your target publisher template.'
      );

    doc.end();
  });
}
