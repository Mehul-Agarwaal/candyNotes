import { AppError } from '../utils/AppError.js';

/**
 * Validates req.body and/or req.query against Zod schemas.
 * @param {{ body?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny }} schemas
 */
export function validate(schemas) {
  return (req, _res, next) => {
    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        return next(
          new AppError(
            'Validation failed',
            400,
            'VALIDATION_ERROR',
            result.error.flatten().fieldErrors
          )
        );
      }
      req.body = result.data;
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        return next(
          new AppError(
            'Invalid query parameters',
            400,
            'VALIDATION_ERROR',
            result.error.flatten().fieldErrors
          )
        );
      }
      req.query = result.data;
    }

    return next();
  };
}
