import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createUrl, startTestApp, type TestHarness } from "./helpers.js";

describe("DELETE /urls/:id", () => {
  let harness: TestHarness;

  beforeEach(async () => {
    harness = await startTestApp();
  });
  afterEach(() => harness.close());

  it("removes the record and returns 204", async () => {
    const created = await createUrl(harness, "https://example.com/delete-me");

    const del = await harness.request(`/urls/${created.id}`, { method: "DELETE" });
    expect(del.status).toBe(204);
    expect(await del.text()).toBe("");

    const after = await harness.request(`/urls/${created.id}`);
    expect(after.status).toBe(404);
  });

  it("frees the short code so the redirect now 404s", async () => {
    const created = await createUrl(harness, "https://example.com/free-the-code");

    await harness.request(`/urls/${created.id}`, { method: "DELETE" });

    const redirect = await harness.request(`/${created.shortCode}`, { redirect: "manual" });
    expect(redirect.status).toBe(404);
  });

  it("returns 404 when the id does not exist", async () => {
    const res = await harness.request("/urls/00000000-0000-4000-8000-000000000000", {
      method: "DELETE",
    });
    expect(res.status).toBe(404);
  });

  it("returns 422 for a malformed id", async () => {
    const res = await harness.request("/urls/not-a-uuid", { method: "DELETE" });
    expect(res.status).toBe(422);
  });
});
