
import type { Reporter } from "@playwright/test/reporter";
import fs from "fs";
import nodemailer from "nodemailer";
import { ChartJSNodeCanvas } from "chartjs-node-canvas";
import ArchiveReporter from "./archiveReporter";
import { uploadToSharePoint } from "./sharePointUploader";
import { getConfig } from "./envConfig";

// Content-ID for the inline chart. Must be domain-qualified (RFC 2392): Outlook
// and Exchange fail to resolve a bare token like "chart" and render a red X
// instead of the image.
const CHART_CID = "chart@app.automation";

// Series colours, validated for colour-blind separation against a white surface
// (deuteranopia ΔE 8.6, normal vision 24.1). The amber sits below 3:1 contrast on
// white, which is why every slice also carries a written percentage and the table
// above repeats the numbers — identity is never colour-alone.
const SERIES = {
  passed:  "#15803D",
  failed:  "#DC2626",
  skipped: "#D4A017"
} as const;

// Email palette.
const INK        = "#0B2340"; // headings, header band
const INK_BODY   = "#334155"; // body copy
const INK_MUTED  = "#64748B"; // secondary copy
const BORDER     = "#E3E8EF";
const SURFACE    = "#FFFFFF";
const PAGE_BG    = "#EEF2F7";

// The donut is rendered at 2× its display size so it stays sharp on high-DPI
// screens; every dimension inside generateChart() is therefore doubled.
// Square so the donut fills the card's full height rather than leaving bands of
// empty canvas above and below it.
const CHART_RENDER_W  = 380;
const CHART_RENDER_H  = 380;
const CHART_DISPLAY_W = 190;
const CHART_DISPLAY_H = 190;

// Width of the legend block. Fixed rather than fluid so the share/count column
// sits just after the labels instead of being pushed to the far edge.
const LEGEND_W = 250;

// Rounded info bar carrying the run-specific remark (SharePoint link, or why it
// is missing). Returns "" when there is nothing to say, so the bar disappears
// rather than showing an empty box.
function buildInfoBar(content: string): string {
  if (!content) return "";

  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
         style="background-color:#EFF4FB; border:1px solid #D9E4F5; border-radius:8px;">
    <tr>
      <td width="44" valign="top" style="padding:12px 0 12px 14px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td width="22" height="22" align="center" valign="middle"
                style="width:22px; height:22px; background-color:#2563EB; border-radius:11px;
                       font-family:Georgia,serif; font-size:13px; font-weight:bold; color:#FFFFFF;">i</td>
          </tr>
        </table>
      </td>
      <td style="padding:12px 14px 12px 0; font-family:Arial,sans-serif; font-size:12.5px;
                 line-height:19px; color:#1F3A5F;">${content}</td>
    </tr>
  </table>`;
}

// ✅ Types
interface TestResults {
  passed: number;
  failed: number;
  skipped: number;
}

// ✅ Parse Playwright JSON
function getResults(): TestResults {
  const raw = JSON.parse(fs.readFileSync("results.json", "utf-8"));


return {
    passed: raw.stats.expected + raw.stats.flaky,
    failed: raw.stats.unexpected,
    skipped: raw.stats.skipped
  };

}

// ✅ Generate Donut Chart
// Legend-less by design: the identity of each slice is carried by the HTML legend
// beside it in the email, which also shows the counts.
async function generateChart(data: TestResults): Promise<void> {
  const chartCanvas = new ChartJSNodeCanvas({ width: CHART_RENDER_W, height: CHART_RENDER_H });

  const total = data.passed + data.failed + data.skipped;
  const share = (value: number): number => (total > 0 ? (value / total) * 100 : 0);

  // Draws each slice's share inside the arc. Chart.js ships no datalabels, so
  // this inline plugin paints the text once the arcs are down.
  const percentageLabels = {
    id: "segmentPercentages",
    afterDatasetsDraw(chart: any): void {
      const ctx = chart.ctx;
      const arcs = chart.getDatasetMeta(0).data;
      const values = chart.data.datasets[0].data as number[];

      ctx.save();
      ctx.font = "bold 22px Arial";        // 11px at display size
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#FFFFFF";

      arcs.forEach((arc: any, index: number) => {
        const percent = share(values[index]);

        // Below ~7% the arc is too narrow to hold a label without spilling over
        // its neighbours — the legend still reports the exact figure.
        if (percent < 7) return;

        const { x, y } = arc.getCenterPoint();
        ctx.fillText(`${percent.toFixed(1)}%`, x, y);
      });

      ctx.restore();
    }
  };

  const config = {
    type: "doughnut" as const,
    data: {
      labels: ["Passed", "Failed", "Skipped"],
      datasets: [
        {
          data: [data.passed, data.failed, data.skipped],
          backgroundColor: [SERIES.passed, SERIES.failed, SERIES.skipped],
          // A white ring between slices reads as a gap rather than a stroke.
          borderColor: "#FFFFFF",
          borderWidth: 6
        }
      ]
    },
    options: {
      // Hole is 40% of the donut's diameter, i.e. a ring ~30% of the diameter wide.
      cutout: "40%",
      layout: { padding: 8 },
      plugins: {
        legend: { display: false },
        tooltip: { enabled: false }
      }
    },
    plugins: [percentageLabels]
  };

  const buffer = await chartCanvas.renderToBuffer(config);
  fs.writeFileSync("chart.png", buffer);
}

// ✅ Generate HTML Email
// Built entirely from nested tables with inline styles — the only layout email
// clients render consistently. Outlook ignores border-radius, which degrades to
// square corners and nothing else.
function generateHTML(data: TestResults, infoBar: string): string {
  const total = data.passed + data.failed + data.skipped;
  const env = process.env.TEST_ENV ?? "";

  const percent = (value: number): string =>
    total > 0 ? ((value / total) * 100).toFixed(1) : "0.0";

  // One row of the chart legend: colour dot, label, then share and count.
  const legendRow = (label: string, color: string, value: number, last = false): string => {
    const rule = last ? "none" : "1px solid #EEF2F6";

    return `
      <tr>
        <td style="padding:9px 0; border-bottom:${rule};">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td width="18" valign="middle" style="width:18px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td width="10" height="10" style="width:10px; height:10px; font-size:0; line-height:0;
                               background-color:${color}; border-radius:5px;">&nbsp;</td>
                  </tr>
                </table>
              </td>
              <td valign="middle" style="font-family:Arial,sans-serif; font-size:13px; color:${INK_BODY};">${label}</td>
            </tr>
          </table>
        </td>
        <td align="right" valign="middle" style="padding:9px 0; border-bottom:${rule};
                   font-family:Arial,sans-serif; font-size:13px; color:${INK_MUTED}; white-space:nowrap;">
          ${percent(value)}% <span style="color:#94A3B8;">(${value})</span>
        </td>
      </tr>`;
  };

  // Section heading: a short colour bar followed by spaced small caps.
  const sectionHeading = (title: string): string => `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
      <tr>
        <td width="4" style="width:4px; background-color:#2563EB; border-radius:2px;
                   font-size:0; line-height:0;">&nbsp;</td>
        <td style="padding-left:10px; font-family:Arial,sans-serif; font-size:12.5px; font-weight:bold;
                   letter-spacing:0.8px; text-transform:uppercase; color:${INK};">${title}</td>
      </tr>
    </table>`;

  const headerCell = (label: string): string => `
    <th align="center" style="padding:11px 10px; font-family:Arial,sans-serif; font-size:11px;
               font-weight:bold; letter-spacing:0.6px; text-transform:uppercase;
               color:#FFFFFF; background-color:${INK}; border:1px solid ${INK};">${label}</th>`;

  const countCell = (value: number, color: string): string => `
    <td align="center" style="padding:13px 10px; font-family:Arial,sans-serif; font-size:15px;
               font-weight:bold; color:${color}; border:1px solid ${BORDER}; text-align:center;">${value}</td>`;

  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
       style="background-color:${PAGE_BG}; margin:0; padding:0;">
  <tr>
    <td align="center" style="padding:24px 12px;">

      <table role="presentation" width="640" cellpadding="0" cellspacing="0" border="0"
             style="width:640px; max-width:100%; background-color:${SURFACE}; border:1px solid ${BORDER};
                    border-radius:12px; overflow:hidden;">

        <!-- Header band -->
        <tr>
          <td style="background-color:${INK}; padding:22px 24px;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0">
              <tr>
                <td width="46" valign="top" style="width:46px;">
                  <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td width="40" height="40" align="center" valign="middle"
                          style="width:40px; height:40px; background-color:${SERIES.passed};
                                 border-radius:20px; font-family:Arial,sans-serif; font-size:20px;
                                 font-weight:bold; color:#FFFFFF;">&#10003;</td>
                    </tr>
                  </table>
                </td>
                <td style="padding-left:14px;">
                  <div style="font-family:Arial,sans-serif; font-size:19px; font-weight:bold;
                              color:#FFFFFF; padding-bottom:6px;">Hello Team,</div>
                  <div style="font-family:Arial,sans-serif; font-size:13.5px; line-height:20px; color:#C3D2E4;">
                    Suite Execution has been completed on the <b style="color:#FFFFFF;">${env}</b> environment.<br/>
                    Please find the details of the execution below:
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Execution overview -->
        <tr>
          <td style="padding:22px 24px 0 24px;">
            ${sectionHeading("Execution Overview")}
          </td>
        </tr>
        <tr>
          <td style="padding:12px 24px 0 24px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
                   style="border-collapse:collapse;">
              <tr>
                ${headerCell("Environment")}
                ${headerCell("Total Executed<br/>Test Cases")}
                ${headerCell("Passed")}
                ${headerCell("Failed")}
                ${headerCell("Skipped")}
              </tr>
              <tr>
                <td align="center" style="padding:13px 10px; font-family:Arial,sans-serif; font-size:14px;
                           color:${INK_BODY}; border:1px solid ${BORDER}; text-align:center;">${env}</td>
                <td align="center" style="padding:13px 10px; font-family:Arial,sans-serif; font-size:15px;
                           font-weight:bold; color:${INK}; border:1px solid ${BORDER}; text-align:center;">${total}</td>
                ${countCell(data.passed, SERIES.passed)}
                ${countCell(data.failed, SERIES.failed)}
                ${countCell(data.skipped, SERIES.skipped)}
              </tr>
            </table>
          </td>
        </tr>

        <!-- Pass rate -->
        <tr>
          <td style="padding:16px 24px 0 24px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
                   style="background-color:#F0FAF3; border:1px solid #CDEBD8; border-radius:10px;">
              <tr>
                <td width="62" align="center" valign="middle" style="width:62px; padding:14px 0 14px 14px;">
                  <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td width="36" height="36" align="center" valign="middle"
                          style="width:36px; height:36px; background-color:${SERIES.passed}; border-radius:18px;
                                 font-family:Arial,sans-serif; font-size:15px; font-weight:bold;
                                 color:#FFFFFF;">%</td>
                    </tr>
                  </table>
                </td>
                <td style="padding:14px 14px 14px 12px;">
                  <div style="font-family:Arial,sans-serif; font-size:11px; font-weight:bold;
                              letter-spacing:0.7px; text-transform:uppercase; color:#55705F;
                              padding-bottom:3px;">Pass % (Success Rate)</div>
                  <div style="font-family:Arial,sans-serif; font-size:23px; font-weight:bold;
                              color:${SERIES.passed};">${percent(data.passed)}%</div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Chart card -->
        <tr>
          <td style="padding:16px 24px 0 24px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
                   style="border:1px solid ${BORDER}; border-radius:10px;">
              <tr>
                <td style="padding:16px 16px 0 16px;">
                  ${sectionHeading("Practice: Test Execution Summary")}
                </td>
              </tr>
              <tr>
                <td style="padding:6px 16px 16px 16px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      <td valign="middle" style="padding-right:12px;">
                        <table role="presentation" width="${LEGEND_W}" cellpadding="0" cellspacing="0" border="0"
                               style="width:${LEGEND_W}px;">
                          ${legendRow("Passed", SERIES.passed, data.passed)}
                          ${legendRow("Failed", SERIES.failed, data.failed)}
                          ${legendRow("Skipped", SERIES.skipped, data.skipped, true)}
                        </table>
                      </td>
                      <td width="${CHART_DISPLAY_W}" align="right" valign="middle"
                          style="width:${CHART_DISPLAY_W}px;">
                        <img src="cid:${CHART_CID}" alt="Passed ${percent(data.passed)}%, failed ${percent(data.failed)}%, skipped ${percent(data.skipped)}%"
                             width="${CHART_DISPLAY_W}" height="${CHART_DISPLAY_H}"
                             style="width:${CHART_DISPLAY_W}px; height:${CHART_DISPLAY_H}px; display:block; border:0;" />
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Run-specific remark -->
        ${infoBar ? `<tr><td style="padding:16px 24px 0 24px;">${infoBar}</td></tr>` : ""}

        <!-- Footer -->
        <tr>
          <td align="center" style="padding:18px 24px 20px 24px;">
            <div style="font-family:Arial,sans-serif; font-size:11.5px; color:#94A3B8;">
              Note: This is a system generated email.
            </div>
          </td>
        </tr>

      </table>

    </td>
  </tr>
</table>`;
}

// ✅ Is the execution email enabled?
// Driven by the SEND_EMAIL flag declared at the top of playwright.config.ts,
// which also accepts a SEND_EMAIL=false override from the shell or CI.
// Anything other than an explicit 'false' keeps the email switched on.
function isExecutionEmailEnabled(): boolean {
  return (process.env.SEND_EMAIL ?? "true").trim().toLowerCase() !== "false";
}

// ✅ Send Email
async function sendEmail(data: TestResults): Promise<void> {

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST ?? "smtp.sendgrid.net",
  port: Number(process.env.SMTP_PORT ?? 587),    // 587 (STARTTLS) is universally allowed; 465 (SSL) is often blocked by firewalls
  secure: false,
  auth: {
    user: process.env.SMTP_USER ?? "apikey",
    pass: process.env.SMTP_PASSWORD ?? ""
  }
});


  const attachments: nodemailer.SendMailOptions["attachments"] = [
    {
      filename: "chart.png",
      content: fs.readFileSync("./chart.png"),
      contentType: "image/png",
      cid: CHART_CID,
      // Mark as inline so clients resolve the cid: <img> reference and
      // don't demote it to a plain download-only attachment.
      contentDisposition: "inline"
    }
  ];

  // Upload the report zip to SharePoint and embed a link in the email.
  // The zip is never attached to the mail itself — it is retrieved either from
  // SharePoint or from the local report-archive folder.
  const archivedZip = ArchiveReporter.lastArchivedZip;
  let infoBarContent = "";

  if (archivedZip && fs.existsSync(archivedZip)) {
    const spConfig = getConfig().sharePoint;
    const sharePointLink = spConfig ? await uploadToSharePoint(archivedZip, spConfig) : null;

    if (sharePointLink) {
      infoBarContent =
        `<b>Full Playwright Report:</b> ` +
        `<a href="${sharePointLink}" target="_blank" style="color:#1D4ED8;">View on SharePoint</a>`;
    } else {
      console.warn(
        "[ExecutionEmailReporter] SharePoint upload unavailable or failed; no report link in email."
      );
      infoBarContent =
        `<b>Note:</b> The full report could not be uploaded to SharePoint. ` +
        `Retrieve it from the local <b>report-archive</b> folder.`;
    }
  } else {
    console.warn("[ExecutionEmailReporter] No archived report zip found.");
  }

  const htmlContent = generateHTML(data, buildInfoBar(infoBarContent));

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM ?? '"QA Automation" <noreply@example.com>',
    to: process.env.EMAIL_TO ?? "",
    subject: `✅ Practice: Playwright Execution Report - ${process.env.TEST_ENV} Environment`,
    html: htmlContent,
    attachments
  });

  // Log the per-recipient outcome: SendGrid can accept a message at the SMTP
  // level while silently dropping an address that sits on its suppression list,
  // so "sent successfully" alone does not mean everyone was delivered to.
  console.log(`✅ Email sent — accepted: ${info.accepted.join(", ") || "none"}`);

  if (info.rejected.length > 0) {
    console.warn(`⚠️  Rejected recipients: ${info.rejected.join(", ")}`);
  }

  console.log(`   messageId: ${info.messageId} | SMTP response: ${info.response}`);
}

// ✅ Custom reporter — runs after the 'json' reporter writes results.json.
// IMPORTANT: keep this entry LAST in the reporter array in playwright.config.ts,
// otherwise results.json may not exist yet when onEnd runs.
class ExecutionEmailReporter implements Reporter {
  private executedTests = 0;

  // Counts tests that actually ran. On `npx playwright test --list` (and other
  // no-run invocations) this stays 0, so we skip sending an email.
  onTestEnd(): void {
    this.executedTests += 1;
  }

  async onEnd(): Promise<void> {
    if (!isExecutionEmailEnabled()) {
      console.log(
        "[ExecutionEmailReporter] Execution email is disabled (SEND_EMAIL=false); skipping."
      );
      return;
    }

    if (this.executedTests === 0) {
      console.log("[ExecutionEmailReporter] No tests were executed; skipping execution email.");
      return;
    }

    try {
      const results = getResults();
      await generateChart(results);
      await sendEmail(results);
    } catch (error) {
      console.error("[ExecutionEmailReporter] Failed to send execution email:", error);
    }
  }
}

export default ExecutionEmailReporter;
