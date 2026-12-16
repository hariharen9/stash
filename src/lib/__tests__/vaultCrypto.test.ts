import { describe, expect, it } from "vitest";
import {
  createVaultMaterial,
  decryptVaultPayload,
  dekBytesToKey,
  encryptVaultPayload,
  rewrapVaultDek,
  unwrapVaultDekBytes,
  type VaultPayload,
} from "../vaultCrypto";

describe("vault crypto", () => {
  it("creates a vault and unwraps the same key with the right passphrase", async () => {
    const { material, dekRaw } = await createVaultMaterial("correct horse battery");
    const payload: VaultPayload = {
      v: 1,
      type: "link",
      text: "note",
      url: "https://example.com",
      title: "Example",
      siteName: "example.com",
      tags: ["secret"],
    };
    const encrypted = await encryptVaultPayload(dekRaw, payload);
    const unwrapped = await unwrapVaultDekBytes("correct horse battery", material);
    expect(unwrapped).not.toBeNull();
    const decoded = await decryptVaultPayload(
      unwrapped!,
      encrypted.ciphertext,
      encrypted.iv,
    );
    expect(decoded).toEqual(payload);
  });

  it("rejects a wrong passphrase", async () => {
    const { material } = await createVaultMaterial("right passphrase");
    expect(await unwrapVaultDekBytes("wrong passphrase", material)).toBeNull();
  });

  it("rewraps the same DEK under a new passphrase without re-encrypting items", async () => {
    const { material, dekRaw } = await createVaultMaterial("old passphrase");
    const dek = await dekBytesToKey(dekRaw);
    const payload: VaultPayload = {
      v: 1,
      type: "text",
      text: "private",
      tags: [],
    };
    const encrypted = await encryptVaultPayload(dek, payload);
    const rotated = await rewrapVaultDek(dekRaw, "new passphrase");
    expect(await unwrapVaultDekBytes("old passphrase", rotated)).toBeNull();
    const newDek = await unwrapVaultDekBytes("new passphrase", rotated);
    expect(newDek).not.toBeNull();
    const decoded = await decryptVaultPayload(
      await dekBytesToKey(newDek!),
      encrypted.ciphertext,
      encrypted.iv,
    );
    expect(decoded).toEqual(payload);
    expect(rotated.kdfSalt).not.toBe(material.kdfSalt);
  });
});
