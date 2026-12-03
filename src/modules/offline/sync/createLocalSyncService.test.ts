import { describe, expect, it } from "vitest";
import type { SyncStatus } from "../../../shared/contracts";
import { createMemoryBackend } from "../storage/backend";
import { createIdbStorage } from "../storage/createIdbStorage";
import { offlineMessages } from "../offline.messages";
import { createLocalSyncService, SYNC_NOT_AVAILABLE } from "./createLocalSyncService";
import { createMemoryQueueBackend } from "./queueBackend";

function counter() {
  let n = 0;
  return () => `id-${++n}`;
}

describe("createLocalSyncService (ME-4)", () => {
  it("enfile avec un id et une date, et met à jour pending", async () => {
    const backend = createMemoryQueueBackend();
    const sync = createLocalSyncService({ backend, newId: counter(), now: () => 7 });
    await sync.ready;

    await sync.enqueue({ kind: "score", payload: { score: 10 } });

    expect(await sync.getQueue()).toEqual([{ id: "id-1", kind: "score", payload: { score: 10 }, createdAt: 7 }]);
    expect(sync.getStatus().pending).toBe(1);
  });

  it("copie le payload : une modification ultérieure de l'appelant ne change pas la file", async () => {
    const sync = createLocalSyncService({ backend: createMemoryQueueBackend() });
    const payload = { badges: ["b1"] };
    await sync.enqueue({ kind: "progress", payload });
    payload.badges.push("b2");
    expect((await sync.getQueue())[0]?.payload).toEqual({ badges: ["b1"] });
  });

  it("relit la file existante au démarrage (équivalent d'un rechargement)", async () => {
    const backend = createMemoryQueueBackend();
    const first = createLocalSyncService({ backend });
    await first.enqueue({ kind: "progress", payload: {} });
    await first.enqueue({ kind: "score", payload: {} });

    const reloaded = createLocalSyncService({ backend });
    expect(reloaded.getStatus().pending).toBe(0);
    await reloaded.ready;
    expect(reloaded.getStatus().pending).toBe(2);
  });

  it("flush() n'envoie rien, ne retire rien et le dit (pas de faux succès)", async () => {
    const backend = createMemoryQueueBackend();
    const sync = createLocalSyncService({ backend });
    await sync.enqueue({ kind: "score", payload: {} });
    const seen: SyncStatus[] = [];
    sync.subscribe((s) => seen.push(s));

    const result = await sync.flush();

    expect(result).toEqual({ ok: false, sent: 0, acknowledged: [], error: SYNC_NOT_AVAILABLE });
    expect(await backend.count()).toBe(1);
    expect(sync.getStatus()).toMatchObject({ pending: 1, syncing: false, lastSyncAt: null, lastError: SYNC_NOT_AVAILABLE });
    expect(seen.at(-1)?.lastError).toBe(SYNC_NOT_AVAILABLE);
  });

  it("file illisible au démarrage : erreur visible, pas de crash", async () => {
    const backend = createMemoryQueueBackend();
    backend.count = async () => {
      throw new Error("blocked");
    };
    const sync = createLocalSyncService({ backend });
    await sync.ready;
    expect(sync.getStatus().lastError).toContain("blocked");
  });

  it("de bout en bout avec le storage : chaque écriture arrive dans la file persistante", async () => {
    const queue = createMemoryQueueBackend();
    const sync = createLocalSyncService({ backend: queue });
    const storage = createIdbStorage({ sync, backend: createMemoryBackend() });

    await storage.updateProgress({ solvedRiddles: ["r1"] });
    await storage.setPreferences({ lang: "en" }); // non synchronisé

    const items = await sync.getQueue();
    expect(items.map((i) => i.kind)).toEqual(["progress"]);
    expect(sync.getStatus().pending).toBe(1);
  });
});

describe("offlineMessages", () => {
  it("FR et EN ont exactement les mêmes clés, toutes non vides", () => {
    expect(Object.keys(offlineMessages.fr).sort()).toEqual(Object.keys(offlineMessages.en).sort());
    for (const lang of ["fr", "en"] as const) {
      for (const v of Object.values(offlineMessages[lang])) expect(v.trim()).not.toBe("");
    }
    expect(offlineMessages.fr["sync.pending"]).toContain("{count}");
    expect(offlineMessages.en["sync.pending"]).toContain("{count}");
  });
});
