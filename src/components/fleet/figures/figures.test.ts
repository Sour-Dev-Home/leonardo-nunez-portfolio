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
