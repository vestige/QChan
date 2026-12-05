import { describe, expect, it, vi } from "vitest";

import { dataUrl, loadMetadata } from "./data";

describe("dataUrl", () => {
  it("GitHub PagesのbaseパスからデータURLを作る", () => {
    expect(dataUrl("qzss.czml", "/QChan/")).toBe("/QChan/data/qzss.czml");
  });
});

describe("loadMetadata", () => {
  it("メタデータを検証して返す", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ schemaVersion: "1.0", satelliteIds: ["J02"] }), { status: 200 })
    );
    await expect(loadMetadata(fetcher)).resolves.toMatchObject({ satelliteIds: ["J02"] });
  });

  it("HTTPエラーを説明する", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 404 }));
    await expect(loadMetadata(fetcher)).rejects.toThrow("HTTP 404");
  });
});

