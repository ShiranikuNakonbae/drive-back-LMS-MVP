import { SignJWT, jwtVerify } from "jose";

import { assertEnv } from "@/lib/env";

const encoder = new TextEncoder();

function getSecret() {
  return encoder.encode(assertEnv("materialAccessSecret"));
}

export async function createMaterialAccessToken(
  userId: string,
  materialId: string,
) {
  const expiresInSeconds = 60 * 30;
  const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);

  const token = await new SignJWT({ materialId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${expiresInSeconds}s`)
    .sign(getSecret());

  return {
    token,
    expiresAt,
  };
}

export async function verifyMaterialAccessToken(token: string) {
  const { payload } = await jwtVerify(token, getSecret());

  return {
    userId: payload.sub,
    materialId:
      typeof payload.materialId === "string" ? payload.materialId : undefined,
  };
}
