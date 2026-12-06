import { describe, expect, it } from "vitest";
import * as w from "./worker-dies";
import * as d from "./drill-clocks";
import * as c from "./credentials";
import * as a from "./alert-rule";
import * as j from "./one-job";

const PRIVATE = /[A-Z]:\\|\/Users\/|claude\.ai|workers\.dev/;

describe("D1 worker dies", () => {
  it("uses the broker's 60 s lease, renewed at two thirds of it", () => {
    expect(w.LEASE_SECONDS).toBe(60);
    expect(w.RENEW_EVERY_SECONDS).toBe(40);
    expect(w.RENEW_EVERY_SECONDS).toBe((w.LEASE_SECONDS * 2) / 3);
    expect(w.RENEWALS).toEqual([40, 80]);
  });

  it("expires the lease 60 s after the last renewal, and says nothing runs then", () => {
    expect(w.EXPIRES_AT).toBe(140);
    expect(w.EXPIRES_AT).toBe(w.RENEWALS.at(-1)! + w.LEASE_SECONDS);
    const text = w.STEPS.join(" ");
    expect(text).toMatch(/no reaper/);
    expect(text).toMatch(/token A/);
    expect(text).toMatch(/token B/);
  });

  it("leaves out the three-failures variant and invents no number", () => {
    const text = w.STEPS.join(" ");
    expect(text).not.toMatch(/dead|three|3 attempts/i);
    const allowed = new Set(["1", "2", "0", "40", "60", "80", "140", "2.5"]);
    for (const n of text.match(/\d+(\.\d+)?/g) ?? []) expect(allowed.has(n)).toBe(true);
    expect(text).not.toMatch(PRIVATE);
  });
});

describe("D2 drill clocks", () => {
  const marks = (id: string) => d.DRILLS.find((x) => x.id === id)!.marks.map((m) => m.t);
  it("derives each offset from the logged UTC times in ADR 0024 and the learning log", () => {
    expect(d.DRILLS.map((x) => x.id)).toEqual(["budget", "flood", "revocation"]);
    expect(marks("budget")).toEqual([0, 33, 138, 420]);
    expect(marks("flood")).toEqual([2, 77, 91]);
    expect(marks("revocation")).toEqual([0, 44, 60]);
  });
  it("writes offsets as minutes:seconds", () => {
    expect([0, 33, 138, 420, 91].map(d.clock)).toEqual(["0:00", "0:33", "2:18", "7:00", "1:31"]);
  });
});

describe("A2 credential lifetimes", () => {
  it("lists the six credentials with the code's lifetimes", () => {
    expect(c.ROWS.map((r) => [r.id, r.seconds])).toEqual([
      ["lease", 60],
      ["put", 300],
      ["get", 600],
      ["aws-session", 3600],
      ["worker-token", null],
      ["aws-key", null],
    ]);
  });
  it("puts the log scale where the mockup's ticks are", () => {
    expect(c.logX(1)).toBeCloseTo(16, 0);
    expect(c.logX(60)).toBeCloseTo(132.6, 0);
    expect(c.logX(600)).toBeCloseTo(198.3, 0);
    expect(c.logX(3600)).toBeCloseTo(249.3, 0);
    expect(c.logX(86400)).toBeCloseTo(339.5, 0);
  });
});

describe("T2 alert rule", () => {
  it("goes pending at 600 s and fires 2 minutes later", () => {
    expect(a.THRESHOLD_SECONDS).toBe(600);
    expect(a.FOR_SECONDS).toBe(120);
    expect(a.FIRES_AT).toBe(720);
  });
  it("maps ten failures, with exactly one known gap: the kill switch itself", () => {
    expect(a.COVERAGE).toHaveLength(10);
    const gaps = a.COVERAGE.filter((r) => r.gap);
    expect(gaps).toHaveLength(1);
    expect(gaps[0].failure).toMatch(/kill switch/i);
  });
  it("quotes the thresholds the repo has", () => {
    const text = a.COVERAGE.map((r) => r.signal).join("\n");
    for (const s of ["95%", "15 min", "10 min", "300 s", "6 regions", "600 s", "$20", "$5"]) expect(text).toContain(s);
    expect(text).not.toMatch(PRIVATE);
  });
});

describe("A1 one job", () => {
  it("has five steps and S3's measured refusals", () => {
    expect(j.STEPS).toHaveLength(5);
    expect(j.S3_REFUSALS).toEqual({ wrongLength: 403, wrongHash: 400, secondWrite: 412 });
  });
  it("uses the 10 minute GET link, the 5 minute PUT link and a 40 s renewal", () => {
    expect([j.GET_SECONDS, j.PUT_SECONDS, j.RENEW_EVERY_SECONDS]).toEqual([600, 300, 40]);
  });
});

describe("playhead timing: each --at is (t / axis) × sweep", () => {
  it("D1 wide and phone", () => {
    const wide = (t: number) => ((t * w.WIDE.perSecond) / w.WIDE.extent) * w.WIDE.sweep;
    const phone = (t: number) => ((t * w.PHONE.perSecond) / w.PHONE.extent) * w.PHONE.sweep;
    for (const t of [0, ...w.RENEWALS, w.EXPIRES_AT]) {
      expect(Number(w.atWide(t))).toBeCloseTo(wide(t), 3);
      expect(Number(w.atPhone(t))).toBeCloseTo(phone(t), 3);
    }
    // the values the approved drawing carried
    expect([w.atWide(40), w.atWide(80), w.atWide(140)]).toEqual(["0.152", "0.304", "0.532"]);
    expect(w.atPhone(40)).toBe("0.160");
    expect(w.xWide(w.EXPIRES_AT)).toBe(282);
    expect(w.yPhone(w.EXPIRES_AT)).toBe(239);
    expect(w.EXPIRIES).toEqual([60, 100, 140]);
  });
  it("D2 over its 7 minute axis", () => {
    expect(d.AXIS_SECONDS).toBe(420);
    for (const t of [0, 33, 138, 420]) expect(Number(d.atTime(t))).toBeCloseTo((t / d.AXIS_SECONDS) * d.SWEEP, 3);
    expect(d.atTime(420)).toBe("0.850");
  });
  it("T2 at the threshold and at firing", () => {
    for (const t of [a.THRESHOLD_SECONDS, a.FIRES_AT]) expect(Number(a.atTime(t))).toBeCloseTo((t / a.AXIS_SECONDS) * a.SWEEP, 3);
    expect([a.atTime(a.THRESHOLD_SECONDS), a.atTime(a.FIRES_AT)]).toEqual(["0.607", "0.729"]);
    expect(Number(a.xWide(a.THRESHOLD_SECONDS).toFixed(1))).toBe(285.7);
    expect(Number(a.xPhone(a.FIRES_AT).toFixed(1))).toBe(266.3);
  });
});

describe("wording that measures something specific", () => {
  it("A2 says the 60 s runs from a new token registry to the 401, per named token", () => {
    const text = [...c.LIST, c.DESC, ...c.ROWS.map((r) => r.scope)].join("\n");
    expect(text).not.toMatch(/per device/i);
    expect(text).toMatch(/per named token|one per name/);
    expect(c.DESC).toMatch(/401 about 60 seconds after a new token registry/);
    expect(c.REGISTRY_TO_401_SECONDS).toBe(60);
    expect(c.ROWS.find((r) => r.id === "worker-token")!.scope).toMatch(/401 about 60 s after a new registry/);
  });
  it("D2 marks the flood offsets as approximate, and the 89 s as exact", () => {
    expect(d.LIST[1]).toMatch(/about 20:57:00/);
    expect(d.LIST[1]).toMatch(/at about 0:02/);
    expect(d.DESC).toMatch(/about 1:31/);
    expect(d.FLOOD_LOG_TO_BLOCK_SECONDS).toBe(89);
  });
  it("T2 says the rules are evaluated every minute", () => {
    expect(a.EVAL_INTERVAL_SECONDS).toBe(60);
    expect(a.STEPS.join(" ")).toMatch(/evaluated every minute \(interval: 1m\)/);
  });
  it("D1, A1 and T2 texts follow their constants", () => {
    expect(w.DESC).toContain(`${w.EXPIRES_AT} seconds`);
    expect(j.DESC).toContain(`a ${j.minutes(j.GET_SECONDS)} GET link`);
    expect(j.min(j.PUT_SECONDS)).toBe("5 min");
    expect(a.DESC).toContain(`${a.FIRES_AT / 60} minutes`);
  });
});
