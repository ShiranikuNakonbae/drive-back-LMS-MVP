export const env = {
  appName: "Drive LMS",
  nextAuthUrl: process.env.NEXTAUTH_URL ?? "http://localhost:3000",
  nextAuthSecret: process.env.NEXTAUTH_SECRET ?? "",
  googleHostedDomain: process.env.GOOGLE_HOSTED_DOMAIN ?? "",
  materialAccessSecret:
    process.env.MATERIAL_ACCESS_TOKEN_SECRET ?? process.env.NEXTAUTH_SECRET ?? "",
  googleDriveClientEmail: process.env.GOOGLE_DRIVE_CLIENT_EMAIL ?? "",
  googleDrivePrivateKey: (process.env.GOOGLE_DRIVE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
  googleDriveSharedDriveId: process.env.GOOGLE_DRIVE_SHARED_DRIVE_ID ?? "",
};

export function assertEnv(name: keyof typeof env) {
  const value = env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}
