import type { Response } from "express";
import requireRole, { STAFF_ROLES } from "../src/middleware/requireRole";

// Minimal Express Response test double that records the status code.
function mockRes() {
  const res: any = {};
  res.status = jest.fn().mockImplementation((code: number) => {
    res.statusCode = code;
    return res;
  });
  res.json = jest.fn().mockReturnValue(res);
  return res as Response & { statusCode: number };
}

describe("requireRole authorization middleware", () => {
  it("calls next() when the user's role is allowed", () => {
    const req = { user: { role: "admin" } } as any;
    const res = mockRes();
    const next = jest.fn();

    requireRole("admin")(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it("returns 403 when the user's role is not allowed", () => {
    const req = { user: { role: "receptionist" } } as any;
    const res = mockRes();
    const next = jest.fn();

    requireRole("admin")(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it("returns 401 when no authenticated user is attached", () => {
    const req = {} as any;
    const res = mockRes();
    const next = jest.fn();

    requireRole("admin")(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it("accepts any one of several allowed roles", () => {
    const next1 = jest.fn();
    const next2 = jest.fn();

    requireRole("admin", "doctor")({ user: { role: "doctor" } } as any, mockRes(), next1);
    requireRole("admin", "doctor")({ user: { role: "admin" } } as any, mockRes(), next2);

    expect(next1).toHaveBeenCalledTimes(1);
    expect(next2).toHaveBeenCalledTimes(1);
  });

  it("STAFF_ROLES excludes attendance_viewer (and blocks it)", () => {
    expect(STAFF_ROLES).toEqual(["admin", "doctor", "receptionist"]);

    const res = mockRes();
    const next = jest.fn();
    requireRole(...STAFF_ROLES)(
      { user: { role: "attendance_viewer" } } as any,
      res,
      next
    );

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });
});
