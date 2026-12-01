import { describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST as identifyPostRoute } from "@/app/api/v1/identify/route";
import { GET as identifyGetRoute } from "@/app/api/v1/identify/[jobId]/route";
import { POST as addRefImageRoute } from "@/app/api/v1/admin/reference-images/route";
import { identifyRateLimiter } from "@/lib/security/rate-limiter";
import { civicRepo } from "@/lib/db/repository";

function makePngFile(filename: string, marker = ""): File {
  const pngHeader = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  ]);
  const markerBytes = new TextEncoder().encode(` ${marker}`);
  const combined = new Uint8Array(pngHeader.length + markerBytes.length);
  combined.set(pngHeader, 0);
  combined.set(markerBytes, pngHeader.length);
  return new File([combined], filename, { type: "image/png" });
}

async function runIdentifyFlow(file: File, hints?: { state?: string; house?: string }) {
  const formData = new FormData();
  formData.append("image", file);
  if (hints?.state) formData.append("state", hints.state);
  if (hints?.house) formData.append("house", hints.house);

  const postReq = new NextRequest("http://localhost:3000/api/v1/identify", {
    method: "POST",
    body: formData as any,
  });
  const postRes = await identifyPostRoute(postReq);
  const postJson = await postRes.json();

  expect(postRes.status).toBe(202);
  expect(postJson.data.status).toBe("queued");

  const jobId = postJson.data.jobId as string;
  const getReq = new NextRequest(`http://localhost:3000/api/v1/identify/${jobId}`);
  const getRes = await identifyGetRoute(getReq, { params: Promise.resolve({ jobId }) });
  const getJson = await getRes.json();

  return { jobId, postJson, getRes, getJson };
}

describe("Phase 7 Integration: Photo Identification & Admin Reference Image APIs", () => {
  beforeEach(() => {
    identifyRateLimiter.reset();
  });

  it("identifies a matching single portrait as 'possible_match', deletes ephemeral upload, and omits raw embeddings", async () => {
    const file = makePngFile("portrait.png", "nl_subject:narendra-modi");
    const { jobId, getRes, getJson } = await runIdentifyFlow(file, {
      state: "Uttar Pradesh",
      house: "Lok Sabha",
    });

    expect(getRes.status).toBe(200);
    expect(getJson.data.status).toBe("completed");
    expect(getJson.data.imageDeleted).toBe(true);
    expect(civicRepo.hasEphemeralImageBytes(jobId)).toBe(false);

    expect(getJson.data.faces.length).toBe(1);
    const face = getJson.data.faces[0];
    expect(face.status).toBe("possible_match");
    expect(face.matches[0].slug).toBe("narendra-modi");
    expect(face.matches[0].status).toBe("possible_match");
    expect(face.matches[0].similarity).toBeGreaterThanOrEqual(0.78);
    expect(face.matches[0].metadataCrossCheck).toContain("Uttar Pradesh");

    // Ensure no raw embedding vector leaks in public JSON
    expect(JSON.stringify(getJson)).not.toContain('"embedding"');
  });

  it("handles multi-face group photos by mapping known leaders and abstaining on bystander faces", async () => {
    const file = makePngFile("group.png", "nl_scenario:group_parliament");
    const { getRes, getJson } = await runIdentifyFlow(file);

    expect(getRes.status).toBe(200);
    expect(getJson.data.faces.length).toBe(3);

    expect(getJson.data.faces[0].status).toBe("possible_match");
    expect(getJson.data.faces[0].matches[0].slug).toBe("narendra-modi");

    expect(getJson.data.faces[1].status).toBe("possible_match");
    expect(getJson.data.faces[1].matches[0].slug).toBe("rahul-gandhi");

    // Person 3 must NOT be forced to map to a politician
    expect(getJson.data.faces[2].status).toBe("no_confident_match");
    expect(getJson.data.faces[2].matches).toEqual([]);
  });

  it("abstains on unknown upload, low-quality image, and no-face image", async () => {
    const unknown = await runIdentifyFlow(makePngFile("unknown-person.png", "random-person-abc"));
    expect(unknown.getJson.data.faces[0].status).toBe("no_confident_match");
    expect(unknown.getJson.data.faces[0].notice).toContain("No confident match found.");

    const lowQuality = await runIdentifyFlow(makePngFile("blur.png", "nl_scenario:low_quality"));
    expect(lowQuality.getJson.data.faces[0].status).toBe("low_quality");

    const noFace = await runIdentifyFlow(makePngFile("building.png", "nl_scenario:no_face"));
    expect(noFace.getJson.data.faces).toEqual([]);
    expect(noFace.getJson.data.imageIssue).toBe("no_face");
  });

  it("rejects invalid/malicious uploads on POST /api/v1/identify", async () => {
    const fakeForm = new FormData();
    const textBytes = new TextEncoder().encode("<svg><script>alert(1)</script></svg>");
    fakeForm.append("image", new File([textBytes], "bad.png", { type: "image/png" }));

    const res = await identifyPostRoute(
      new NextRequest("http://localhost:3000/api/v1/identify", {
        method: "POST",
        body: fakeForm as any,
      })
    );
    expect(res.status).toBe(400);
  });

  it("POST /api/v1/admin/reference-images enforces RBAC & SSRF allow-list and logs audit event", async () => {
    // Reject USER role
    const userRes = await addRefImageRoute(
      new NextRequest("http://localhost:3000/api/v1/admin/reference-images", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-netalens-role": "USER" },
        body: JSON.stringify({
          politicianId: "narendra-modi",
          storageKey: "ref-portraits/test.jpg",
          sourceUrl: "https://www.pmindia.gov.in/portrait.jpg",
        }),
      })
    );
    expect(userRes.status).toBe(403);

    // Reject unapproved/SSRF URL
    const ssrfRes = await addRefImageRoute(
      new NextRequest("http://localhost:3000/api/v1/admin/reference-images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          politicianId: "narendra-modi",
          storageKey: "ref-portraits/test.jpg",
          sourceUrl: "https://localhost/internal.jpg",
        }),
      })
    );
    expect(ssrfRes.status).toBe(403);

    // Approve valid admin addition
    const okRes = await addRefImageRoute(
      new NextRequest("http://localhost:3000/api/v1/admin/reference-images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          politicianId: "narendra-modi",
          storageKey: "ref-portraits/pmo-portrait-2025.jpg",
          sourceUrl: "https://www.pmindia.gov.in/portrait-2025.jpg",
          sourceName: "PMO Official Portrait 2025",
          approved: true,
        }),
      })
    );
    const okJson = await okRes.json();
    expect(okRes.status).toBe(201);
    expect(okJson.data.referenceImage.approved).toBe(true);
    expect(okJson.data.auditLogged).toBe(true);
  });
});
