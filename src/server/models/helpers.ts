import mongoose, { Model, Schema } from "mongoose";

/**
 * Reuse a compiled model across hot reloads.
 * `schema` is typed as `object` on purpose: passing the deeply inferred Schema<...> type to a
 * Schema-typed parameter makes the TypeScript compiler run out of memory with Mongoose 9.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function define(name: string, schema: object): Model<any> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (mongoose.models[name] as Model<any>) ?? mongoose.model(name, schema as Schema);
}
export const ObjectId = Schema.Types.ObjectId;
export const timestamps = { timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" } } as const;
