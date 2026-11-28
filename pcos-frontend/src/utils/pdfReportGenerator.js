import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const THEME = {
  tealPrimary: [0, 120, 111],      // #00786F
  tealDark: [4, 78, 74],           // #044E4A
  tealSoft: [240, 253, 250],       // #F0FDFA
  tealBorder: [153, 246, 228],     // #99F6E4
  tealMint: [204, 251, 241],       // #CCFBF1
  roseAccent: [225, 29, 72],       // #E11D48
  roseSoft: [255, 241, 242],       // #FFF1F2
  roseBorder: [254, 205, 211],     // #FECDD3
  amberAccent: [180, 83, 9],       // #B45309
  amberSoft: [255, 251, 235],      // #FFFBEB
  amberBorder: [253, 230, 138],    // #FDE68A
  emeraldAccent: [5, 150, 105],    // #059669
  slate900: [15, 23, 42],          // #0F172A
  slate700: [51, 65, 85],          // #334155
  slate500: [100, 116, 139],       // #64748B
  slate400: [148, 163, 184],       // #94A3B8
  slate100: [241, 245, 249],       // #F1F5F9
  slate50: [248, 250, 252],        // #F8FAFC
  slateBorder: [226, 232, 240],    // #E2E8F0
  white: [255, 255, 255],
};

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 14;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = PAGE_H - 12;
const SAFE_BOTTOM = PAGE_H - 20;

export function buildReportFilename(patientName, now = new Date()) {
  const safeName = (patientName || 'Femora_User')
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'Femora_User';

  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');

  return `${safeName}_${yyyy}-${mm}-${dd}_${hh}-${min}-${ss}.pdf`;
}

async function loadCircularLogoDataUrl() {
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = '/logo.jpg';
    });

    const size = 180;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(img, 0, 0, size, size);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

function getRiskPalette(category) {
  const lower = String(category || '').toLowerCase();
  if (lower.includes('high') || lower.includes('elevated')) {
    return {
      fg: THEME.roseAccent,
      bg: THEME.roseSoft,
      border: THEME.roseBorder,
      label: category || 'Elevated Risk',
    };
  }
  if (lower.includes('moderate')) {
    return {
      fg: THEME.amberAccent,
      bg: THEME.amberSoft,
      border: THEME.amberBorder,
      label: category || 'Moderate Risk',
    };
  }
  return {
    fg: THEME.tealPrimary,
    bg: THEME.tealSoft,
    border: THEME.tealBorder,
    label: category || 'Low Risk',
  };
}

function formatDateTimeHuman(d) {
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function humanizeFactorName(key) {
  const map = {
    irregular_cycles: 'Menstrual Cycle Regularity',
    bmi_factor: 'Body Mass Index (BMI) Factor',
    hirsutism: 'Excess Facial / Body Hair (Hirsutism)',
    family_history: 'Family History (PCOS / Metabolic)',
    adult_acne: 'Persistent Adult / Jawline Acne',
    insulin_resistance: 'Insulin Sensitivity Indicators',
    polycystic_ultrasound: 'Polycystic Ovarian Morphology (Ultrasound)',
  };
  return map[key] || key.replace(/_/g, ' ');
}

function drawRoundedBox(doc, x, y, w, h, r, fillRgb, strokeRgb = null, lineWidth = 0.3) {
  doc.setFillColor(...fillRgb);
  if (strokeRgb) {
    doc.setDrawColor(...strokeRgb);
    doc.setLineWidth(lineWidth);
    doc.roundedRect(x, y, w, h, r, r, 'FD');
  } else {
    doc.roundedRect(x, y, w, h, r, r, 'F');
  }
}

function ensureSpace(doc, cursorY, neededHeight) {
  if (cursorY + neededHeight <= SAFE_BOTTOM) {
    return cursorY;
  }
  doc.addPage();
  return 22;
}

function drawSectionHeading(doc, cursorY, numberStr, title, subtitle = '') {
  const y = ensureSpace(doc, cursorY, 20);
  // Number badge circle
  doc.setFillColor(...THEME.tealPrimary);
  doc.circle(MARGIN + 3.5, y + 3.2, 3.3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...THEME.white);
  doc.text(numberStr, MARGIN + 3.5, y + 4.3, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...THEME.slate900);
  doc.text(title, MARGIN + 9.5, y + 4.4);

  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...THEME.slate500);
    doc.text(subtitle, MARGIN + 9.5, y + 9.2);
  }

  const lineY = subtitle ? y + 11.5 : y + 7.5;
  doc.setDrawColor(...THEME.tealBorder);
  doc.setLineWidth(0.4);
  doc.line(MARGIN, lineY, PAGE_W - MARGIN, lineY);
  return lineY + 4.5;
}

function drawRiskGauge(doc, x, y, w, score) {
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const barH = 4.2;

  // Background track segmented: Low (0-30), Moderate (30-60), Elevated (60-100)
  const wLow = w * 0.3;
  const wMod = w * 0.3;
  const wHigh = w * 0.4;

  doc.setFillColor(204, 251, 241); // teal-100
  doc.roundedRect(x, y, wLow, barH, 1.5, 1.5, 'F');
  doc.setFillColor(254, 243, 199); // amber-100
  doc.rect(x + wLow - 1, y, wMod + 1, barH, 'F');
  doc.setFillColor(255, 228, 230); // rose-100
  doc.roundedRect(x + wLow + wMod - 1, y, wHigh + 1, barH, 1.5, 1.5, 'F');

  // Fill up to marker
  const fillW = Math.max(2, (clamped / 100) * w);
  const fillColor =
    clamped >= 60 ? THEME.roseAccent : clamped >= 30 ? THEME.amberAccent : THEME.tealPrimary;
  doc.setFillColor(...fillColor);
  doc.roundedRect(x, y, fillW, barH, 1.5, 1.5, 'F');

  // Marker pin
  const pinX = x + (clamped / 100) * w;
  doc.setFillColor(...THEME.white);
  doc.setDrawColor(...fillColor);
  doc.setLineWidth(0.8);
  doc.circle(pinX, y + barH / 2, 2.3, 'FD');

  // Axis labels
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...THEME.slate500);
  doc.text('0% Low (<30%)', x, y + barH + 3.8);
  doc.text('Moderate (30-59%)', x + w * 0.32, y + barH + 3.8);
  doc.text('Elevated (60-100%)', x + w, y + barH + 3.8, { align: 'right' });
}

function drawHorizontalSymptomBars(doc, cursorY, symptomsList) {
  const barRowH = 9.5;
  const totalH = symptomsList.length * barRowH + 8;
  let y = ensureSpace(doc, cursorY, totalH);

  drawRoundedBox(doc, MARGIN, y, CONTENT_W, totalH, 3, THEME.slate50, THEME.slateBorder, 0.3);
  y += 6;

  const labelX = MARGIN + 4;
  const trackX = MARGIN + 44;
  const trackW = CONTENT_W - 86;

  symptomsList.forEach((sym) => {
    const val = Math.max(0, Math.min(10, Number(sym.severity) || 0));
    const fillColor =
      val >= 7 ? THEME.roseAccent : val >= 4 ? THEME.amberAccent : THEME.tealPrimary;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...THEME.slate700);
    doc.text(sym.name, labelX, y + 3.2);

    // Track
    doc.setFillColor(...THEME.slateBorder);
    doc.roundedRect(trackX, y, trackW, 3.6, 1.5, 1.5, 'F');

    // Fill
    if (val > 0) {
      doc.setFillColor(...fillColor);
      doc.roundedRect(trackX, y, Math.max(2, (val / 10) * trackW), 3.6, 1.5, 1.5, 'F');
    }

    // Right metrics
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...THEME.slate900);
    doc.text(`${val.toFixed(1)}/10`, trackX + trackW + 4, y + 3.1);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...THEME.slate500);
    doc.text(`(${sym.percentage}% >= 3)`, PAGE_W - MARGIN - 4, y + 3.1, { align: 'right' });

    y += barRowH;
  });

  return y + 4;
}

function addRunningChromes(doc, patientName, timestampStr) {
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);

    if (p > 1) {
      // Subtle top running header on pages 2+
      doc.setFillColor(...THEME.tealSoft);
      doc.rect(0, 0, PAGE_W, 13, 'F');
      doc.setDrawColor(...THEME.tealBorder);
      doc.setLineWidth(0.35);
      doc.line(0, 13, PAGE_W, 13);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...THEME.tealPrimary);
      doc.text('femora.', MARGIN, 8.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...THEME.slate700);
      doc.text(`Analytical Health & PCOS Risk Report  |  ${patientName}`, MARGIN + 16, 8.5);

      doc.setTextColor(...THEME.slate500);
      doc.text(timestampStr, PAGE_W - MARGIN, 8.5, { align: 'right' });
    }

    // Footer on every page
    doc.setDrawColor(...THEME.slateBorder);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, FOOTER_Y - 4, PAGE_W - MARGIN, FOOTER_Y - 4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...THEME.slate500);
    doc.text(
      'Femora Companion Report — Informational tracking & screening summary only; not a medical diagnosis.',
      MARGIN,
      FOOTER_Y
    );

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...THEME.tealPrimary);
    doc.text(`Page ${p} of ${totalPages}`, PAGE_W - MARGIN, FOOTER_Y, { align: 'right' });
  }
}

/**
 * Generates and downloads a structured Femora analytical PDF saved as `name_date_time.pdf`.
 */
export async function generateFemoraPdfReport(reportData, options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const profile = reportData?.profile || {};
  const patientName = reportData?.patient_name || profile.full_name || 'Femora User';
  const filename = buildReportFilename(patientName, now);
  const generatedLabel = formatDateTimeHuman(now);
  const logoDataUrl = await loadCircularLogoDataUrl();

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  doc.setProperties({
    title: `Femora Analytical Health & Risk Report - ${patientName}`,
    subject: 'PCOS Monitoring, Analytics & Consultation Summary',
    author: 'Femora Health Companion',
    creator: 'Femora Web Application',
  });

  // ------------------------------------------------------------------
  // PAGE 1 BRANDED HEADER BANNER
  // ------------------------------------------------------------------
  doc.setFillColor(...THEME.tealPrimary);
  doc.rect(0, 0, PAGE_W, 33, 'F');
  doc.setFillColor(...THEME.tealDark);
  doc.rect(PAGE_W - 74, 0, 74, 33, 'F');

  // Subtle blush bottom accent stripe under header
  doc.setFillColor(...THEME.roseSoft);
  doc.rect(0, 33, PAGE_W, 2.2, 'F');

  // Brand logo + wordmark
  if (logoDataUrl) {
    doc.setFillColor(...THEME.white);
    doc.circle(MARGIN + 9.5, 16.5, 10.2, 'F');
    doc.addImage(logoDataUrl, 'PNG', MARGIN + 0.5, 7.5, 18, 18);
  } else {
    doc.setFillColor(...THEME.white);
    doc.circle(MARGIN + 9.5, 16.5, 9.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...THEME.tealPrimary);
    doc.text('f', MARGIN + 9.5, 18.2, { align: 'center' });
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...THEME.white);
  doc.text('femora.', MARGIN + 23, 15.8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...THEME.tealMint);
  doc.text('your cycle, your rhythm', MARGIN + 23.2, 21.5);

  // Header right report badge
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...THEME.white);
  doc.text('PCOS ANALYTICAL & RISK REPORT', PAGE_W - MARGIN, 13.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...THEME.tealMint);
  doc.text(`Generated: ${generatedLabel}`, PAGE_W - MARGIN, 19.2, { align: 'right' });
  doc.text(`Format: Structured Consultation Summary`, PAGE_W - MARGIN, 24.4, { align: 'right' });

  let y = 41;

  // ------------------------------------------------------------------
  // 1. PATIENT PROFILE & EXECUTIVE HEALTH METRICS
  // ------------------------------------------------------------------
  y = drawSectionHeading(
    doc,
    y,
    '1',
    'Patient Profile & Baseline Metrics',
    'Self-reported account profile and overview indicators'
  );

  const bmiVal = reportData?.patient_bmi
    ? `${reportData.patient_bmi} kg/m2`
    : profile.weight_kg && profile.height_cm
    ? `${(profile.weight_kg / ((profile.height_cm / 100) ** 2)).toFixed(1)} kg/m2`
    : 'Not recorded';

  const diagnosisLabel = profile.pcos_diagnosed
    ? `Diagnosed${profile.diagnosis_year ? ` (${profile.diagnosis_year})` : ''}`
    : 'Monitoring / Unconfirmed';

  const profileRows = [
    [
      { content: 'Patient Name', styles: { fontStyle: 'bold', textColor: THEME.slate500 } },
      patientName,
      { content: 'PCOS Status', styles: { fontStyle: 'bold', textColor: THEME.slate500 } },
      diagnosisLabel,
    ],
    [
      { content: 'Age / Biometrics', styles: { fontStyle: 'bold', textColor: THEME.slate500 } },
      `${profile.age || reportData?.patient_age || '—'} yrs  |  ${profile.height_cm ? `${profile.height_cm} cm` : '—'}  |  ${profile.weight_kg ? `${profile.weight_kg} kg` : '—'}`,
      { content: 'Body Mass Index', styles: { fontStyle: 'bold', textColor: THEME.slate500 } },
      bmiVal,
    ],
    [
      { content: 'Daily Targets', styles: { fontStyle: 'bold', textColor: THEME.slate500 } },
      `Sleep: ${profile.target_sleep_hours ?? 8.0}h   |   Hydration: ${profile.target_water_liters ?? 2.5}L`,
      { content: 'Contact / Account', styles: { fontStyle: 'bold', textColor: THEME.slate500 } },
      profile.email || '—',
    ],
  ];

  if (profile.medical_history || reportData?.medical_history) {
    profileRows.push([
      { content: 'Medical Notes', styles: { fontStyle: 'bold', textColor: THEME.slate500 } },
      {
        content: profile.medical_history || reportData.medical_history,
        colSpan: 3,
        styles: { textColor: THEME.slate700 },
      },
    ]);
  }

  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN },
    body: profileRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.6,
      textColor: THEME.slate900,
      lineColor: THEME.slateBorder,
      lineWidth: 0.25,
    },
    alternateRowStyles: { fillColor: THEME.slate50 },
    columnStyles: {
      0: { cellWidth: 30, fillColor: THEME.tealSoft },
      1: { cellWidth: 62 },
      2: { cellWidth: 30, fillColor: THEME.tealSoft },
      3: { cellWidth: 60 },
    },
  });

  y = (doc.lastAutoTable?.finalY ?? y + 28) + 5;

  // 4 Executive KPI Summary Cards
  y = ensureSpace(doc, y, 27);
  const risk = reportData?.risk_assessment || reportData?.rotterdam_evaluation || null;
  const cycleA = reportData?.cycle_analytics || {};
  const symA = reportData?.symptom_analytics || {};
  const lifeA = reportData?.lifestyle_analytics || {};

  const riskPal = getRiskPalette(risk?.risk_category || risk?.risk_level);
  const cardGap = 3;
  const cardW = (CONTENT_W - cardGap * 3) / 4;
  const cardH = 23;

  const kpiCards = [
    {
      label: 'PCOS RISK INDEX',
      value: risk ? `${risk.risk_score}%` : 'Pending',
      sub: risk ? riskPal.label : 'Not assessed',
      bg: risk ? riskPal.bg : THEME.slate50,
      border: risk ? riskPal.border : THEME.slateBorder,
      fg: risk ? riskPal.fg : THEME.slate500,
    },
    {
      label: 'AVG CYCLE LENGTH',
      value: cycleA.has_data ? `${cycleA.avg_cycle_length} Days` : 'No Logs',
      sub: cycleA.has_data
        ? `${cycleA.history?.length || 0} cycles (SD ${cycleA.cycle_variance}d)`
        : 'Awaiting period log',
      bg: THEME.roseSoft,
      border: THEME.roseBorder,
      fg: THEME.roseAccent,
    },
    {
      label: 'AVG SYMPTOM SCORE',
      value: symA.has_data ? `${symA.average_severity} / 10` : 'No Logs',
      sub: symA.has_data ? `${symA.severity_level} (${symA.total_logs} entries)` : 'Awaiting symptom log',
      bg: THEME.amberSoft,
      border: THEME.amberBorder,
      fg: THEME.amberAccent,
    },
    {
      label: 'WELLNESS SCORE',
      value: lifeA.has_data ? `${lifeA.wellness_score} / 100` : 'No Logs',
      sub: lifeA.has_data ? `Avg sleep ${lifeA.avg_sleep_monthly}h/night` : 'Awaiting lifestyle log',
      bg: THEME.tealSoft,
      border: THEME.tealBorder,
      fg: THEME.tealPrimary,
    },
  ];

  kpiCards.forEach((c, idx) => {
    const cx = MARGIN + idx * (cardW + cardGap);
    drawRoundedBox(doc, cx, y, cardW, cardH, 2.5, c.bg, c.border, 0.35);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...c.fg);
    doc.text(c.label, cx + 3.2, y + 5.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(...THEME.slate900);
    doc.text(c.value, cx + 3.2, y + 13.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...THEME.slate700);
    doc.text(String(c.sub).slice(0, 28), cx + 3.2, y + 19.3);
  });

  y += cardH + 8;

  // ------------------------------------------------------------------
  // 2. PERSONALIZED PCOS RISK & ROTTERDAM ASSESSMENT ANALYSIS
  // ------------------------------------------------------------------
  y = drawSectionHeading(
    doc,
    y,
    '2',
    'PCOS Risk & Rotterdam Criteria Analysis',
    'Structured breakdown of self-reported clinical indicators and scoring weights'
  );

  if (risk) {
    const summaryText =
      risk.educational_summary ||
      risk.recommendations?.[0] ||
      'Review these recorded factors with a qualified gynecologist or endocrinologist.';
    const wrappedSummary = doc.splitTextToSize(summaryText, CONTENT_W - 10);
    const boxH = 31 + wrappedSummary.length * 4;

    y = ensureSpace(doc, y, boxH + 4);
    drawRoundedBox(doc, MARGIN, y, CONTENT_W, boxH, 3, THEME.slate50, riskPal.border, 0.4);

    // Top row of Risk Card
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...THEME.slate900);
    doc.text(
      `Classification: ${risk.risk_category || risk.risk_level || 'Assessed'}  (${risk.risk_score ?? 0}%)`,
      MARGIN + 5,
      y + 7
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...riskPal.fg);
    doc.text(
      `Assessment Date: ${risk.assessment_date || 'Current'}`,
      PAGE_W - MARGIN - 5,
      y + 7,
      { align: 'right' }
    );

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...THEME.tealDark);
    const patternLine = `Rotterdam Criteria: ${risk.criteria_count ?? 0} of 3 primary signs   |   ${risk.phenotype || 'Screening Summary'}`;
    doc.text(patternLine, MARGIN + 5, y + 12.8);

    // Gauge bar
    drawRiskGauge(doc, MARGIN + 5, y + 16, CONTENT_W - 10, risk.risk_score);

    // Educational summary copy
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...THEME.slate700);
    doc.text(wrappedSummary, MARGIN + 5, y + 28.5);

    y += boxH + 4.5;

    // Factor-by-factor Breakdown Table
    const fb = risk.factor_breakdown || {};
    const factorKeys = [
      'irregular_cycles',
      'hirsutism',
      'adult_acne',
      'polycystic_ultrasound',
      'insulin_resistance',
      'bmi_factor',
      'family_history',
    ].filter((k) => fb[k] && typeof fb[k] === 'object');

    if (factorKeys.length > 0) {
      y = ensureSpace(doc, y, 30);
      autoTable(doc, {
        startY: y,
        margin: { left: MARGIN, right: MARGIN },
        head: [['Evaluated Marker', 'Status', 'Weight', 'Clinical / Analytical Detail']],
        body: factorKeys.map((k) => {
          const item = fb[k];
          return [
            humanizeFactorName(k),
            {
              content: item.present ? 'Present' : 'Not Reported',
              styles: {
                fontStyle: 'bold',
                textColor: item.present ? THEME.roseAccent : THEME.emeraldAccent,
              },
            },
            item.present ? `+${item.weight ?? 0} pts` : '0 pts',
            item.detail || '—',
          ];
        }),
        theme: 'striped',
        headStyles: {
          fillColor: THEME.tealPrimary,
          textColor: THEME.white,
          fontStyle: 'bold',
          fontSize: 8.5,
        },
        styles: {
          font: 'helvetica',
          fontSize: 8,
          cellPadding: 2.5,
          textColor: THEME.slate700,
          lineColor: THEME.slateBorder,
        },
        alternateRowStyles: { fillColor: THEME.slate50 },
        columnStyles: {
          0: { cellWidth: 50, fontStyle: 'bold', textColor: THEME.slate900 },
          1: { cellWidth: 26 },
          2: { cellWidth: 18, halign: 'center' },
          3: { cellWidth: 88 },
        },
      });
      y = (doc.lastAutoTable?.finalY ?? y + 25) + 4.5;
    }

    // Recommendations callout
    const recs = Array.isArray(risk.recommendations) ? risk.recommendations : [];
    if (recs.length > 0) {
      const recLines = recs.flatMap((r) => doc.splitTextToSize(`- ${r}`, CONTENT_W - 10));
      const recH = recLines.length * 4.2 + 12;
      y = ensureSpace(doc, y, recH);
      drawRoundedBox(doc, MARGIN, y, CONTENT_W, recH, 2.5, THEME.tealSoft, THEME.tealBorder, 0.3);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...THEME.tealDark);
      doc.text('Personalized Follow-Up Recommendations', MARGIN + 4.5, y + 6);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...THEME.slate700);
      doc.text(recLines, MARGIN + 4.5, y + 11.2);
      y += recH + 4;
    }

    // Historical risk progression if multiple assessments recorded
    const riskHistory = Array.isArray(reportData?.risk_history) ? reportData.risk_history : [];
    if (riskHistory.length > 1) {
      y = ensureSpace(doc, y, 28);
      autoTable(doc, {
        startY: y,
        margin: { left: MARGIN, right: MARGIN },
        head: [['Assessment Date', 'Score', 'Category', 'Criteria Met', 'Pattern']],
        body: riskHistory.slice(0, 5).map((r) => [
          r.assessment_date || '—',
          `${r.risk_score ?? 0}%`,
          r.risk_category || r.risk_level || '—',
          `${r.criteria_count ?? 0} of 3`,
          r.phenotype || '—',
        ]),
        theme: 'grid',
        headStyles: {
          fillColor: THEME.tealDark,
          textColor: THEME.white,
          fontSize: 8,
          fontStyle: 'bold',
        },
        styles: {
          fontSize: 7.8,
          cellPadding: 2.2,
          textColor: THEME.slate700,
          lineColor: THEME.slateBorder,
        },
      });
      y = (doc.lastAutoTable?.finalY ?? y + 20) + 5;
    }
  } else {
    y = ensureSpace(doc, y, 16);
    drawRoundedBox(doc, MARGIN, y, CONTENT_W, 14, 2.5, THEME.slate50, THEME.slateBorder, 0.3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...THEME.slate500);
    doc.text(
      'No PCOS Risk Check completed yet. Complete the Rotterdam checklist in Femora to populate this section.',
      MARGIN + 5,
      y + 8.5
    );
    y += 20;
  }

  // ------------------------------------------------------------------
  // 3. CYCLE ANALYTICS & RECORDED HISTORY
  // ------------------------------------------------------------------
  y = drawSectionHeading(
    doc,
    y,
    '3',
    'Cycle Analytics & Menstrual History',
    'Cycle predictions are statistical estimates derived from your logged intervals'
  );

  if (cycleA.has_data) {
    y = ensureSpace(doc, y, 22);
    autoTable(doc, {
      startY: y,
      margin: { left: MARGIN, right: MARGIN },
      body: [
        [
          { content: 'Current Cycle Day / Phase', styles: { fontStyle: 'bold', fillColor: THEME.roseSoft } },
          cycleA.current_cycle_day > 0
            ? `Day ${cycleA.current_cycle_day} — ${cycleA.current_phase}`
            : cycleA.current_phase,
          { content: 'Regularity & Variance', styles: { fontStyle: 'bold', fillColor: THEME.roseSoft } },
          `Score ${cycleA.regularity_score}/100  (SD: ${cycleA.cycle_variance} days)`,
        ],
        [
          { content: 'Estimated Next Period', styles: { fontStyle: 'bold', fillColor: THEME.roseSoft } },
          cycleA.next_predicted_start || '—',
          { content: 'Estimated Fertile Window', styles: { fontStyle: 'bold', fillColor: THEME.roseSoft } },
          cycleA.fertile_window?.start && cycleA.fertile_window?.end
            ? `${cycleA.fertile_window.start} to ${cycleA.fertile_window.end}`
            : '—',
        ],
      ],
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2.5, textColor: THEME.slate900, lineColor: THEME.roseBorder },
      columnStyles: { 0: { cellWidth: 42 }, 1: { cellWidth: 49 }, 2: { cellWidth: 42 }, 3: { cellWidth: 49 } },
    });
    y = (doc.lastAutoTable?.finalY ?? y + 18) + 4;

    const history = Array.isArray(cycleA.history) ? cycleA.history.slice(0, 8) : [];
    if (history.length > 0) {
      y = ensureSpace(doc, y, 28);
      autoTable(doc, {
        startY: y,
        margin: { left: MARGIN, right: MARGIN },
        head: [['Period Start', 'End Date', 'Cycle Length', 'Bleeding Days', 'Flow Intensity', 'Cervical Mucus']],
        body: history.map((h) => [
          h.start_date || '—',
          h.end_date || '—',
          `${h.total_cycle_length ?? ((h.period_duration ?? 5) + (h.cycle_length ?? 21))} days (${h.cycle_length ?? 21}d gap)`,
          `${h.period_duration ?? 5} days`,
          h.flow_intensity || 'Medium',
          h.cervical_mucus || 'Dry / None',
        ]),
        theme: 'striped',
        headStyles: { fillColor: THEME.roseAccent, textColor: THEME.white, fontSize: 8, fontStyle: 'bold' },
        styles: { fontSize: 8, cellPadding: 2.2, textColor: THEME.slate700, lineColor: THEME.slateBorder },
        alternateRowStyles: { fillColor: THEME.roseSoft },
      });
      y = (doc.lastAutoTable?.finalY ?? y + 24) + 6;
    }
  } else {
    y = ensureSpace(doc, y, 16);
    drawRoundedBox(doc, MARGIN, y, CONTENT_W, 14, 2.5, THEME.slate50, THEME.slateBorder, 0.3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...THEME.slate500);
    doc.text('No period dates logged yet.', MARGIN + 5, y + 8.5);
    y += 20;
  }

  // ------------------------------------------------------------------
  // 4. SYMPTOM BURDEN & SEVERITY PROFILE
  // ------------------------------------------------------------------
  y = drawSectionHeading(
    doc,
    y,
    '4',
    'Symptom Frequency & Severity Distribution',
    'Mean severity ratings (0-10 scale) and prevalence across recorded symptom entries'
  );

  if (symA.has_data && Array.isArray(symA.all_symptoms) && symA.all_symptoms.length > 0) {
    y = drawHorizontalSymptomBars(doc, y, symA.all_symptoms);

    const dist = symA.severity_distribution || {};
    y = ensureSpace(doc, y, 15);
    drawRoundedBox(doc, MARGIN, y, CONTENT_W, 12, 2.5, THEME.tealSoft, THEME.tealBorder, 0.3);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...THEME.tealDark);
    doc.text(
      `Overall Symptom Distribution (${symA.total_logs} logs):   Mild (0-3): ${dist.mild ?? 0}%    |    Moderate (4-7): ${dist.moderate ?? 0}%    |    Severe (8-10): ${dist.severe ?? 0}%`,
      MARGIN + 5,
      y + 7.5
    );
    y += 17;
  } else {
    y = ensureSpace(doc, y, 16);
    drawRoundedBox(doc, MARGIN, y, CONTENT_W, 14, 2.5, THEME.slate50, THEME.slateBorder, 0.3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...THEME.slate500);
    doc.text('No symptom entries recorded yet.', MARGIN + 5, y + 8.5);
    y += 20;
  }

  // ------------------------------------------------------------------
  // 5. LIFESTYLE METRICS & PEARSON CORRELATIONS
  // ------------------------------------------------------------------
  y = drawSectionHeading(
    doc,
    y,
    '5',
    'Lifestyle Averages & Habit-Symptom Correlations',
    'Statistical Pearson correlations computed when at least 3 paired daily entries exist'
  );

  if (lifeA.has_data) {
    y = ensureSpace(doc, y, 22);
    autoTable(doc, {
      startY: y,
      margin: { left: MARGIN, right: MARGIN },
      head: [['Avg Sleep', 'Avg Water', 'Avg Stress', 'Avg Activity', 'Avg Protein', 'Avg Sugar', 'Paired Days']],
      body: [[
        `${lifeA.avg_sleep_monthly ?? 0} hrs`,
        `${lifeA.avg_water ?? 0} L/day`,
        `${lifeA.avg_stress ?? 0} / 10`,
        `${lifeA.avg_activity ?? 0} mins`,
        `${lifeA.avg_protein ?? 0} g`,
        `${lifeA.avg_sugar ?? 0} g`,
        `${lifeA.paired_days ?? 0} days`,
      ]],
      theme: 'grid',
      headStyles: { fillColor: THEME.tealPrimary, textColor: THEME.white, fontSize: 7.8, fontStyle: 'bold', halign: 'center' },
      styles: { fontSize: 8.2, cellPadding: 2.5, halign: 'center', fontStyle: 'bold', textColor: THEME.slate900, lineColor: THEME.slateBorder },
    });
    y = (doc.lastAutoTable?.finalY ?? y + 16) + 4.5;

    const corrs = lifeA.correlations || {};
    const corrRows = [
      ['Sleep vs. Daytime Fatigue', corrs.sleep_vs_fatigue],
      ['Perceived Stress vs. Symptom Load', corrs.stress_vs_symptom_severity],
      ['Hydration vs. Bloating', corrs.water_vs_bloating],
      ['Physical Activity vs. Mood Swings', corrs.exercise_vs_mood],
      ['Added Sugar vs. Acne Severity', corrs.sugar_vs_acne],
    ]
      .filter(([, obj]) => obj)
      .map(([pairName, obj]) => {
        const insufficient = obj.insufficient_data || obj.coefficient === null || obj.coefficient === undefined;
        return [
          pairName,
          String(obj.sample_size ?? 0),
          insufficient ? 'Insufficient' : String(obj.coefficient),
          obj.relationship || 'Insufficient Data',
          obj.insight || '—',
        ];
      });

    if (corrRows.length > 0) {
      y = ensureSpace(doc, y, 30);
      autoTable(doc, {
        startY: y,
        margin: { left: MARGIN, right: MARGIN },
        head: [['Habit-Symptom Pair', 'n', 'Pearson r', 'Direction', 'Analytical Insight']],
        body: corrRows,
        theme: 'striped',
        headStyles: { fillColor: THEME.tealDark, textColor: THEME.white, fontSize: 8, fontStyle: 'bold' },
        styles: { fontSize: 7.8, cellPadding: 2.3, textColor: THEME.slate700, lineColor: THEME.slateBorder },
        alternateRowStyles: { fillColor: THEME.tealSoft },
        columnStyles: {
          0: { cellWidth: 44, fontStyle: 'bold', textColor: THEME.slate900 },
          1: { cellWidth: 10, halign: 'center' },
          2: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
          3: { cellWidth: 26 },
          4: { cellWidth: 84 },
        },
      });
      y = (doc.lastAutoTable?.finalY ?? y + 25) + 6;
    }
  } else {
    y = ensureSpace(doc, y, 16);
    drawRoundedBox(doc, MARGIN, y, CONTENT_W, 14, 2.5, THEME.slate50, THEME.slateBorder, 0.3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...THEME.slate500);
    doc.text('No lifestyle tracking records available yet.', MARGIN + 5, y + 8.5);
    y += 20;
  }

  // ------------------------------------------------------------------
  // 6. CLINICIAN CONSULTATION CHECKLIST & DISCLAIMER
  // ------------------------------------------------------------------
  y = drawSectionHeading(
    doc,
    y,
    '6',
    'Clinician Discussion Topics & Recommended Lab Checks',
    'Reference discussion items for your gynecologist or endocrinologist appointment'
  );

  y = ensureSpace(doc, y, 38);
  autoTable(doc, {
    startY: y,
    margin: { left: MARGIN, right: MARGIN },
    head: [['Suggested Laboratory / Clinical Check', 'Clinical Purpose']],
    body: [
      ['Fasting Glucose, Fasting Insulin & HbA1c', 'Assesses insulin sensitivity and baseline glycemic regulation'],
      ['Total / Free Testosterone, DHEA-S, LH & FSH', 'Evaluates androgen levels and gonadotropin balance'],
      ['Thyroid-Stimulating Hormone (TSH)', 'Helps exclude thyroid disorders that mimic irregular cycles'],
      ['Serum 25-OH Vitamin D', 'Checks common micronutrient insufficiency associated with PCOS'],
      ['Fasting Lipid Profile', 'Monitors triglycerides and cholesterol cardiovascular baseline'],
      ['Pelvic Ultrasound (Clinician Ordered)', 'Evaluates ovarian morphology where clinically indicated'],
    ],
    theme: 'grid',
    headStyles: { fillColor: THEME.tealPrimary, textColor: THEME.white, fontSize: 8, fontStyle: 'bold' },
    styles: { fontSize: 8, cellPadding: 2.3, textColor: THEME.slate700, lineColor: THEME.slateBorder },
    alternateRowStyles: { fillColor: THEME.slate50 },
    columnStyles: {
      0: { cellWidth: 66, fontStyle: 'bold', textColor: THEME.slate900 },
      1: { cellWidth: 116 },
    },
  });

  y = (doc.lastAutoTable?.finalY ?? y + 36) + 5;

  // Final medical integrity callout
  const disclaimerText =
    'Medical Information Notice: This report is automatically compiled from self-logged records in Femora for educational and physician-consultation preparation purposes. Risk scores and Rotterdam criteria counts do not constitute a clinical diagnosis. Always seek qualified medical advice for diagnosis or treatment decisions.';
  const dLines = doc.splitTextToSize(disclaimerText, CONTENT_W - 10);
  const dBoxH = dLines.length * 4 + 8;
  y = ensureSpace(doc, y, dBoxH + 2);
  drawRoundedBox(doc, MARGIN, y, CONTENT_W, dBoxH, 2.5, THEME.roseSoft, THEME.roseBorder, 0.35);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...THEME.roseAccent);
  doc.text(dLines, MARGIN + 5, y + 6);

  // Stamp running header & page footers across all pages
  addRunningChromes(doc, patientName, generatedLabel);

  // Save directly to browser Downloads as `name_date_time.pdf`
  doc.save(filename);
  return { filename, pageCount: doc.getNumberOfPages() };
}
