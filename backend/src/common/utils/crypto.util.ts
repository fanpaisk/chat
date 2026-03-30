import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

function buildKey(secret: string) {
  return createHash("sha256").update(secret).digest();
}

function getSecret() {
  return process.env.CONFIG_ENCRYPTION_SECRET ?? "replace-with-config-secret";
}

export function encryptText(plainText: string | null | undefined): string | null {
  if (!plainText) {
    return null;
  }

  const iv = randomBytes(16);
  const cipher = createCipheriv("aes-256-cbc", buildKey(getSecret()), iv);
  const encrypted = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  return `${iv.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptText(cipherText: string | null | undefined): string | null {
  if (!cipherText) {
    return null;
  }

  const [ivHex, encryptedHex] = cipherText.split(":");
  if (!ivHex || !encryptedHex) {
    return null;
  }

  const decipher = createDecipheriv(
    "aes-256-cbc",
    buildKey(getSecret()),
    Buffer.from(ivHex, "hex"),
  );
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function maskSecret(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  if (value.length <= 8) {
    return `${value.slice(0, 2)}****`;
  }

  return `${value.slice(0, 4)}****${value.slice(-4)}`;
}