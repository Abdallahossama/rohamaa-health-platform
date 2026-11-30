import { NextFunction, Request, Response } from "express";
import { ZodType } from "zod";

type Source = "body" | "params" | "query";

/**
 * Express middleware factory that validates `req[source]` against a Zod schema.
 *
 * On success the parsed (typed, trimmed, unknown-keys-stripped) value replaces
 * the original, so controllers only ever see data that passed validation. On
 * failure it responds with 400 and a list of field-level issues.
 */
export const validate =
  (schema: ZodType, source: Source = "body") =>
  (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      res.status(400).json({
        success: false,
        message: result.error.issues[0]?.message ?? "VALIDATION_ERROR",
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    if (source === "query") {
      // `req.query` is a getter in Express 5-style typings; mutate in place.
      Object.keys(req.query).forEach((k) => delete (req.query as any)[k]);
      Object.assign(req.query, result.data);
    } else {
      (req as any)[source] = result.data;
    }
    next();
  };
