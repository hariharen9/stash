import type { ItemType } from "./types";

const KDF = "argon2id" as const;
const KDF_PARAMS = {
  m: 65536,
  t: 3,
  p: 1,
  hashLen: 32,
};
const DEK_BYTES = 32;
const IV_BYTES = 12;
const SALT_BYTES = 16;
const VERIFIER_TEXT = "stash-vault-v1";

export interface VaultKeyMaterial {
  kdf: string;
  kdfSalt: string;
  kdfParams: string;
  wrappedDek: string;
  wrappedDekIv: string;
  verifierCiphertext: string;
  verifierIv: string;
}

/** Plaintext content of a vault item (stored only inside ciphertext on the server). */
export interface VaultPayload {
  v: 1;
  type: ItemType;
  text: string;
  url?: string;
  title?: string;
  siteName?: string;
  tags: string[];
}

export interface EncryptedPayload {
  ciphertext: string;
  iv: string;
}

function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toB64Url(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function deriveKek(
  passphrase: string,
  saltB64: string,
  paramsJson: string,
): Promise<Uint8Array> {
  const { argon2id } = await import("hash-wasm");
  const params = JSON.parse(paramsJson) as typeof KDF_PARAMS;
  const result = await argon2id({
    password: passphrase,
    salt: fromBase64(saltB64),
    parallelism: params.p ?? 1,
    iterations: params.t ?? 3,
    memorySize: params.m ?? 65536,
    hashLength: params.hashLen ?? 32,
    outputType: "binary",
  });
  return result instanceof Uint8Array ? result : new Uint8Array(result);
}

export async function kekToKey(kek: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", kek as BufferSource, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

async function encryptBytes(
  key: CryptoKey,
  plain: Uint8Array,
): Promise<{ ciphertext: Uint8Array; iv: Uint8Array }> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: iv as BufferSource },
      key,
      plain as BufferSource,
    ),
  );
  return { ciphertext, iv };
}

async function decryptBytes(
  key: CryptoKey,
  ciphertext: Uint8Array,
  iv: Uint8Array,
): Promise<Uint8Array> {
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv as BufferSource },
    key,
    ciphertext as BufferSource,
  );
  return new Uint8Array(plain);
}

/** Create a fresh vault: random DEK, wrapped by an Argon2id-derived KEK, plus verifier. */
export async function createVaultMaterial(passphrase: string): Promise<{
  material: VaultKeyMaterial;
  dekRaw: Uint8Array;
}> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const paramsJson = JSON.stringify(KDF_PARAMS);
  const kek = await deriveKek(passphrase, toBase64(salt), paramsJson);
  const kekKey = await kekToKey(kek);
  const dekRaw = crypto.getRandomValues(new Uint8Array(DEK_BYTES));
  const wrapped = await encryptBytes(kekKey, dekRaw);
  const verifier = await encryptBytes(
    kekKey,
    new TextEncoder().encode(VERIFIER_TEXT),
  );
  return {
    dekRaw,
    material: {
      kdf: KDF,
      kdfSalt: toBase64(salt),
      kdfParams: paramsJson,
      wrappedDek: toBase64(wrapped.ciphertext),
      wrappedDekIv: toBase64(wrapped.iv),
      verifierCiphertext: toBase64(verifier.ciphertext),
      verifierIv: toBase64(verifier.iv),
    },
  };
}

/** Import raw DEK bytes into a non-extractable AES-GCM key. */
export async function dekBytesToKey(dekRaw: Uint8Array): Promise<CryptoKey> {
  return await crypto.subtle.importKey("raw", dekRaw as BufferSource, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

/** Unwrap the raw DEK bytes with a passphrase; returns null if the passphrase is wrong. */
export async function unwrapVaultDekBytes(
  passphrase: string,
  material: VaultKeyMaterial,
): Promise<Uint8Array | null> {
  try {
    const kek = await deriveKek(passphrase, material.kdfSalt, material.kdfParams);
    const kekKey = await kekToKey(kek);
    await decryptBytes(
      kekKey,
      fromBase64(material.verifierCiphertext),
      fromBase64(material.verifierIv),
    );
    return await decryptBytes(
      kekKey,
      fromBase64(material.wrappedDek),
      fromBase64(material.wrappedDekIv),
    );
  } catch {
    return null;
  }
}

/** Re-wrap the same DEK with a new passphrase (items stay encrypted with the unchanged DEK). */
export async function rewrapVaultDek(
  dekRaw: Uint8Array,
  newPassphrase: string,
): Promise<VaultKeyMaterial> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const paramsJson = JSON.stringify(KDF_PARAMS);
  const kek = await deriveKek(newPassphrase, toBase64(salt), paramsJson);
  const kekKey = await kekToKey(kek);
  const wrapped = await encryptBytes(kekKey, dekRaw);
  const verifier = await encryptBytes(
    kekKey,
    new TextEncoder().encode(VERIFIER_TEXT),
  );
  return {
    kdf: KDF,
    kdfSalt: toBase64(salt),
    kdfParams: paramsJson,
    wrappedDek: toBase64(wrapped.ciphertext),
    wrappedDekIv: toBase64(wrapped.iv),
    verifierCiphertext: toBase64(verifier.ciphertext),
    verifierIv: toBase64(verifier.iv),
  };
}

export async function encryptVaultPayload(
  key: CryptoKey | Uint8Array,
  payload: VaultPayload,
): Promise<EncryptedPayload> {
  const cryptoKey =
    key instanceof Uint8Array ? await dekBytesToKey(key) : key;
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const { ciphertext, iv } = await encryptBytes(cryptoKey, bytes);
  return { ciphertext: toBase64(ciphertext), iv: toBase64(iv) };
}

export async function decryptVaultPayload(
  key: CryptoKey | Uint8Array,
  ciphertextB64: string,
  ivB64: string,
): Promise<VaultPayload> {
  const cryptoKey =
    key instanceof Uint8Array ? await dekBytesToKey(key) : key;
  const plain = await decryptBytes(
    cryptoKey,
    fromBase64(ciphertextB64),
    fromBase64(ivB64),
  );
  return JSON.parse(new TextDecoder().decode(plain)) as VaultPayload;
}

export function randomId(): string {
  return toB64Url(crypto.getRandomValues(new Uint8Array(12)));
}

export const VAULT_KDF = KDF;
export const VAULT_KDF_PARAMS = KDF_PARAMS;
