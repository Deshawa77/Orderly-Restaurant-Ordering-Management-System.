import type { Request, Response, NextFunction } from "express";
import type { UserRole } from "../types/user.types.js";
import type { Permission } from "../types/permission.types.js";
import { AppError } from "../errors/AppError.js";
import { role_permissions } from "../config/rolePermissions.js";

export function authorize(...permission: Permission[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user_role = res.locals.role as UserRole | undefined;

    if (!user_role || !permission.some((permission) => role_permissions[user_role].includes(permission))) {
      throw new AppError("Forbidden: Insufficient permissions", 403);
    }

    next();
  };
}
