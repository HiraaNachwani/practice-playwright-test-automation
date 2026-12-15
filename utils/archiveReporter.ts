import type { Reporter } from '@playwright/test/reporter';
import fs from 'fs';
import path from 'path';
import archiver from 'archiver';

/** Zip the contents of a directory into outPath. Resolves once fully written. */
function zipDirectory(sourceDir: string, outPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const archive = archiver('zip', { zlib: { level: 9 } });
    const stream = fs.createWriteStream(outPath);

    archive.on('error', reject);
    stream.on('error', reject);
    stream.on('close', () => resolve());

    archive.pipe(stream);
    archive.directory(sourceDir, false);
    archive.finalize();
  });
}

/**
 * Custom reporter that archives the generated HTML report.
 *
 * After the built-in `html` reporter writes the `playwright-report` folder,
 * this reporter copies the entire folder (index.html + data/trace/resource
 * assets, so attachments keep working) into a date-named archive:
 *
 *   report-archive/<YYYY-MM-DD>/trace_<HH-mm-ss>/index.html
 *
 * IMPORTANT: list this reporter AFTER the `['html', ...]` entry in
 * playwright.config.ts so the source report already exists when onEnd runs.
 */
class ArchiveReporter implements Reporter {
  // Absolute path to the most recently archived index.html, or null if nothing
  // was archived this run. Read by ExecutionEmailReporter to attach it.
  static lastArchivedIndexHtml: string | null = null;

  // Absolute path to the zip of the most recently archived report folder, or
  // null if nothing was archived this run. Read by ExecutionEmailReporter.
  static lastArchivedZip: string | null = null;

  private readonly sourceReportDir: string;
  private readonly archiveRootDir: string;

  constructor(options: { sourceReportDir?: string; archiveRootDir?: string } = {}) {
    this.sourceReportDir = options.sourceReportDir ?? 'playwright-report';
    this.archiveRootDir  = options.archiveRootDir  ?? 'report-archive';
  }

  async onEnd(): Promise<void> {
    const source = path.resolve(this.sourceReportDir);

    if (!fs.existsSync(path.join(source, 'index.html'))) {
      console.warn(`[ArchiveReporter] No report found in ${source}; nothing to archive.`);
      return;
    }

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');

    const dateFolder = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const timeStamp  = `${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;

    const destDir = path.resolve(this.archiveRootDir, dateFolder, `trace_${timeStamp}`);

    fs.mkdirSync(destDir, { recursive: true });
    fs.cpSync(source, destDir, { recursive: true });

    ArchiveReporter.lastArchivedIndexHtml = path.join(destDir, 'index.html');
    console.log(`[ArchiveReporter] Archived full report to ${ArchiveReporter.lastArchivedIndexHtml}`);

    // Zip the full report folder (index.html + assets) for emailing.
    const zipPath = `${destDir}.zip`;
    try {
      await zipDirectory(destDir, zipPath);
      ArchiveReporter.lastArchivedZip = zipPath;
      console.log(`[ArchiveReporter] Zipped report to ${zipPath}`);
    } catch (error) {
      console.error('[ArchiveReporter] Failed to zip report:', error);
    }
  }
}

export default ArchiveReporter;
