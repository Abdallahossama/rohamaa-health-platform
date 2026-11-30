const userRouter = require("express").Router();
import UserController from "../controllers/UserController";
import requireRole from "../middleware/requireRole";
import {
  validate,
  idParams,
  createUserSchema,
  updateUserSchema,
} from "../validation";

// Authentication is already applied globally (see routes/router.ts) before this
// router is mounted, so req.user is populated for every route here.

// Any authenticated staff member may read their own profile.
// (Add profile route FIRST — order matters for route matching.)
userRouter.get("/profile", UserController.getUserProfile);

// User management is admin-only: creating/updating/deleting users grants
// privileges, so restricting it prevents privilege escalation by lower roles.
userRouter.post("/", requireRole("admin"),
  validate(createUserSchema),
  UserController.createUser);
userRouter.get("/:id", requireRole("admin"), UserController.getUserById);
userRouter.get("/", requireRole("admin"), UserController.getAllUsers);
userRouter.put("/:id", requireRole("admin"),
  validate(idParams, "params"),
  validate(updateUserSchema),
  UserController.updateUser);
userRouter.delete("/:id", requireRole("admin"), UserController.deleteUser);

export default userRouter;
