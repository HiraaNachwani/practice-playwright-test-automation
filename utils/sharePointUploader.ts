import fs from 'fs';
import path from 'path';

export interface SharePointConfig {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  /** UPN of the OneDrive owner, e.g. "user@example.com" */
  oneDriveUser: string;
  /** Folder path inside the drive root, e.g. "Playwright Reports/Reports" */
  uploadFolder: string;
}

// Encode a drive-root-relative path for use in a Graph API URL.
// Spaces become %20; slashes are kept as-is.
function encodePath(p: string): string {
  return p.split('/').map(encodeURIComponent).join('/');
}

async function getAccessToken(cfg: SharePointConfig): Promise<string> {
  const url = `https://login.microsoftonline.com/${cfg.tenantId}/oauth2/v2.0/token`;
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    scope: 'https://graph.microsoft.com/.default',
  });

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) throw new Error(`Token request failed ${res.status}: ${await res.text()}`);
  const json = await res.json() as { access_token: string };
  return json.access_token;
}

async function createUploadSession(
  token: string,
  cfg: SharePointConfig,
  remotePath: string
): Promise<string> {
  const url = `https://graph.microsoft.com/v1.0/users/${cfg.oneDriveUser}/drive/root:/${encodePath(remotePath)}:/createUploadSession`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ item: { '@microsoft.graph.conflictBehavior': 'replace' } }),
  });

  if (!res.ok) throw new Error(`createUploadSession failed ${res.status}: ${await res.text()}`);
  const json = await res.json() as { uploadUrl: string };
  return json.uploadUrl;
}

async function uploadInChunks(uploadUrl: string, filePath: string): Promise<void> {
  const CHUNK_SIZE = 10 * 1024 * 1024; // 10 MB — Graph API recommends multiples of 320 KiB
  const fileSize = fs.statSync(filePath).size;
  const fd = fs.openSync(filePath, 'r');

  try {
    let offset = 0;
    while (offset < fileSize) {
      const chunkSize = Math.min(CHUNK_SIZE, fileSize - offset);
      const buffer = Buffer.alloc(chunkSize);
      fs.readSync(fd, buffer, 0, chunkSize, offset);

      const end = offset + chunkSize - 1;
      const res = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Length': String(chunkSize),
          'Content-Range': `bytes ${offset}-${end}/${fileSize}`,
          'Content-Type': 'application/zip',
        },
        body: buffer,
      });

      // 202 = more chunks expected; 200/201 = upload complete
      if (!res.ok && res.status !== 202) {
        throw new Error(`Chunk upload failed ${res.status}: ${await res.text()}`);
      }

      offset += chunkSize;
      console.log(`[SharePointUploader] ${Math.round((offset / fileSize) * 100)}% uploaded`);
    }
  } finally {
    fs.closeSync(fd);
  }
}

async function createSharingLink(
  token: string,
  cfg: SharePointConfig,
  remotePath: string
): Promise<string> {
  const url = `https://graph.microsoft.com/v1.0/users/${cfg.oneDriveUser}/drive/root:/${encodePath(remotePath)}:/createLink`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'view', scope: 'organization' }),
  });

  if (!res.ok) throw new Error(`createLink failed ${res.status}: ${await res.text()}`);
  const json = await res.json() as { link: { webUrl: string } };
  return json.link.webUrl;
}

/**
 * Uploads a zip to OneDrive for Business via the Graph API and returns a
 * shareable view link. Returns null on failure so callers can fall back
 * gracefully without crashing the reporter.
 */
export async function uploadToSharePoint(
  filePath: string,
  cfg: SharePointConfig
): Promise<string | null> {
  try {
    const fileName = path.basename(filePath);
    const remotePath = `${cfg.uploadFolder}/${fileName}`;

    console.log(`[SharePointUploader] Uploading ${fileName} → OneDrive:${remotePath}`);
    const token = await getAccessToken(cfg);
    const uploadUrl = await createUploadSession(token, cfg, remotePath);
    await uploadInChunks(uploadUrl, filePath);
    const link = await createSharingLink(token, cfg, remotePath);
    console.log(`[SharePointUploader] Done. Link: ${link}`);
    return link;
  } catch (err) {
    console.error('[SharePointUploader] Upload failed:', err);
    return null;
  }
}
