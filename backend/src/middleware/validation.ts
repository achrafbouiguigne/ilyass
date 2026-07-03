import { Request, Response, NextFunction } from "express";
import { AnyZodObject, ZodError } from "zod";
import { sendError } from "../utils/response";

export const validate = (schema: AnyZodObject) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<any> => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      return next();
    } catch (error) {
      if (error instanceof ZodError) {
        return sendError(
          res,
          "Validation failed",
          400,
          error.errors.map((err) => ({
            field: err.path.filter((p) => p !== "body" && p !== "query" && p !== "params").join("."),
            message: err.message,
          }))
        );
      }
      return next(error);
    }
  };
};
