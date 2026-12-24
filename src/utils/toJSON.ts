import type { Schema } from 'mongoose';

/** Expose `_id` as string `id`, dates as ISO strings, hide internals. */
export const applyToJSON = (schema: Schema, hidden: string[] = []) => {
  schema.set('toJSON', {
    versionKey: false,
    transform: (_doc, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      for (const key of hidden) delete ret[key];
      for (const [key, value] of Object.entries(ret)) {
        if (value instanceof Date) ret[key] = value.toISOString();
        else if (value && typeof value === 'object' && 'toHexString' in value) ret[key] = String(value);
      }
      return ret;
    },
  });
};
