import { describe, expect, it, vi } from "vitest";
import type { ConnectionState, NetworkService } from "../shared/contracts";
import { createEmitter } from "../shared/utils/emitter";
import { withNetworkSimulation } from "./withNetworkSimulation";

function fakeReal(initial: ConnectionState = "online") {
  let state = initial;
  const emitter = createEmitter<ConnectionState>();
  const probe = vi.fn(async () => state);
  const service: NetworkService = { getState: () => state, probe, subscribe: emitter.subscribe };
  return {
    service,
    probe,
    set(next: ConnectionState) {
      state = next;
      emitter.emit(next);
    },
  };
}

describe("withNetworkSimulation", () => {
  it("suit l'état réel tant qu'on ne simule pas", () => {
    const real = fakeReal("online");
    const net = withNetworkSimulation(real.service);
    const seen: ConnectionState[] = [];
    net.subscribe((s) => seen.push(s));
    real.set("degraded");
    expect(net.getState()).toBe("degraded");
    expect(net.isSimulated()).toBe(false);
    expect(seen).toEqual(["degraded"]);
  });

  it("force l'état simulé, sans requête, et prévient les abonnés", async () => {
    const real = fakeReal("online");
    const net = withNetworkSimulation(real.service);
    const seen: ConnectionState[] = [];
    net.subscribe((s) => seen.push(s));
    net.simulate("offline");
    expect(net.getState()).toBe("offline");
    expect(net.isSimulated()).toBe(true);
    await expect(net.probe()).resolves.toBe("offline");
    expect(real.probe).not.toHaveBeenCalled();
    expect(seen).toEqual(["offline"]);
  });

  it("ignore les changements réels pendant la simulation, puis revient au réel", () => {
    const real = fakeReal("online");
    const net = withNetworkSimulation(real.service);
    const seen: ConnectionState[] = [];
    net.subscribe((s) => seen.push(s));
    net.simulate("degraded");
    real.set("offline");
    expect(net.getState()).toBe("degraded");
    net.simulate(null);
    expect(net.getState()).toBe("offline");
    expect(net.isSimulated()).toBe(false);
    expect(seen).toEqual(["degraded", "offline"]);
  });

  it("délègue au service réel s'il sait déjà simuler (ME-9)", () => {
    const real = fakeReal("online");
    const capable = { ...real.service, simulate: vi.fn(), isSimulated: () => false };
    expect(withNetworkSimulation(capable)).toBe(capable);
  });
});
