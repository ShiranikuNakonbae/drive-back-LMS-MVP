import { Readable } from "node:stream";

import { google } from "googleapis";

import { assertEnv, env } from "@/lib/env";

const DRIVE_SCOPES = ["https://www.googleapis.com/auth/drive.readonly"];

function getDriveAuth() {
  return new google.auth.JWT({
    email: assertEnv("googleDriveClientEmail"),
    key: assertEnv("googleDrivePrivateKey"),
    scopes: DRIVE_SCOPES,
  });
}

function getDriveClient() {
  return google.drive({
    version: "v3",
    auth: getDriveAuth(),
  });
}

export function isGoogleWorkspaceMimeType(mimeType: string) {
  return mimeType.startsWith("application/vnd.google-apps.");
}

export function getGoogleWorkspaceExportMimeType(mimeType: string) {
  switch (mimeType) {
    case "application/vnd.google-apps.document":
    case "application/vnd.google-apps.presentation":
      return "application/pdf";
    case "application/vnd.google-apps.spreadsheet":
      return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    default:
      return "application/pdf";
  }
}

export async function getDriveFileMetadata(fileId: string) {
  const drive = getDriveClient();

  const response = await drive.files.get({
    fileId,
    supportsAllDrives: Boolean(env.googleDriveSharedDriveId),
    fields: "id, name, mimeType, size, modifiedTime",
  });

  return response.data;
}

export async function getDriveFileStream(fileId: string, mimeType: string, range?: string | null) {
  const drive = getDriveClient();

  if (isGoogleWorkspaceMimeType(mimeType)) {
    const response = await drive.files.export(
      {
        fileId,
        mimeType: getGoogleWorkspaceExportMimeType(mimeType),
      },
      {
        responseType: "stream",
      },
    );

    return {
      stream: response.data as Readable,
      status: 200,
      headers: {
        "content-type": getGoogleWorkspaceExportMimeType(mimeType),
      },
    };
  }

  const response = await drive.files.get(
    {
      fileId,
      alt: "media",
      supportsAllDrives: Boolean(env.googleDriveSharedDriveId),
    },
    {
      responseType: "stream",
      headers: range ? { Range: range } : undefined,
    },
  );

  return {
    stream: response.data as Readable,
    status: response.status ?? 200,
    headers: {
      "content-type": String(response.headers["content-type"] ?? mimeType),
      "content-length": response.headers["content-length"]
        ? String(response.headers["content-length"])
        : undefined,
      "content-range": response.headers["content-range"]
        ? String(response.headers["content-range"])
        : undefined,
      "accept-ranges": response.headers["accept-ranges"]
        ? String(response.headers["accept-ranges"])
        : "bytes",
    },
  };
}

export function toWebStream(stream: Readable) {
  return Readable.toWeb(stream) as ReadableStream<Uint8Array>;
}
