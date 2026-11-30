import { Request, Response, NextFunction } from "express";

export type UserRole = "admin" | "doctor" | "receptionist" | "attendance_viewer";

/**
 * All dashboard staff roles (everyone except the limited attendance_viewer role
 * and patient portal users). Handy shorthand for endpoints that any signed-in
 * staff member may use.
 */
export const STAFF_ROLES: UserRole[] = ["admin", "doctor", "receptionist"];

/**
 * Authorization middleware factory. Ensures the authenticated user's role is one
 * of the allowed roles.
 *
 * MUST run AFTER `authMiddleware`, which verifies the JWT and attaches the
 * decoded payload (including `role`) to `req.user`. This enforces access control
 * on the server so it cannot be bypassed by calling the API directly — the
 * Next.js middleware only guards navigation, not the API.
 *
 * @example
 *   router.use("/statistics", requireRole("admin"), statisticsRouter);
 *   router.post("/", requireRole("admin", "doctor"), controller.create);
 */
const requireRole = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as any).user;

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Unauthorized: No authenticated user",
      });
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      res.status(403).json({
        success: false,
        message: "Forbidden: You do not have permission to access this resource",
      });
      return;
    }

    next();
  };
};

export default requireRole;
