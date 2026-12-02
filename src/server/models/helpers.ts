import mongoose, { Model, Schema } from "mongoose";

/**
 * Reuse a compiled model across hot reloads.
 * `schema` is typed as `object` on purpose: passing the deeply inferred Schema<...> type to a
 * Schema-typed parameter makes the TypeScript compiler run out of memory with Mongoose 9.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function define(name: string, schema: object): Model<any> {
  const existing = mongoose.models[name] as Model<any> | undefined; // eslint-disable-line @typescript-eslint/no-explicit-any
  if (existing && process.env.NODE_ENV !== "production") {
    // After a hot reload the old model may lack fields added since, and Mongoose would silently drop them on save.
    const fresh = Object.keys((schema as Schema).paths).length;
    if (Object.keys(existing.schema.paths).length === fresh) return existing;
    mongoose.deleteModel(name);
    return mongoose.model(name, schema as Schema) as unknown as Model<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  }
  return existing ?? mongoose.model(name, schema as Schema);
}
export const ObjectId = Schema.Types.ObjectId;
export const timestamps = { timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" } } as const;
