import { z } from 'zod';
import { NOTE_COLORS } from '../models/Note.js';

const noteFieldsSchema = z.object({
  title: z.string().max(200).optional().default(''),
  content: z.string().max(100000).optional().default(''),
  color: z.enum(NOTE_COLORS).optional().default('none'),
  pinned: z.boolean().optional().default(false),
});

const changeSchema = z.discriminatedUnion('type', [
  z.object({
    changeId: z.string().uuid(),
    noteId: z.string().uuid(),
    type: z.literal('upsert'),
    baseVersion: z.number().int().min(0),
    fields: noteFieldsSchema,
  }),
  z.object({
    changeId: z.string().uuid(),
    noteId: z.string().uuid(),
    type: z.literal('delete'),
    baseVersion: z.number().int().min(0),
  }),
]);

export const pushSchema = {
  body: z.object({
    deviceId: z.string().uuid(),
    changes: z.array(changeSchema).max(100),
  }),
};

export const pullSchema = {
  query: z.object({
    since: z.coerce.number().int().min(0).default(0),
    limit: z.coerce.number().int().min(1).max(200).default(200),
  }),
};
