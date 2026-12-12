import { User } from '../models/User.js';
import { Note } from '../models/Note.js';
import { ProcessedChange } from '../models/ProcessedChange.js';
import * as sseService from './sse.service.js';

async function nextUserSeq(userId) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { seq: 1 } },
    { new: true, select: 'seq' }
  );
  return user.seq;
}

async function saveProcessedChange(userId, changeId, result) {
  try {
    await ProcessedChange.create({ userId, changeId, result });
  } catch (err) {
    // Ignore duplicate key if a concurrent identical request already recorded it
    if (err.code !== 11000) throw err;
  }
}

function serializeNote(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    noteId: obj.noteId,
    title: obj.title,
    content: obj.content,
    color: obj.color,
    pinned: obj.pinned,
    version: obj.version,
    deleted: obj.deleted,
    seq: obj.seq,
    updatedBy: obj.updatedBy,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

export async function pushChanges(userId, deviceId, changes) {
  const results = [];
  let anyApplied = false;
  let latestSeq = 0;

  for (const change of changes) {
    const { changeId, noteId, type, baseVersion, fields } = change;

    // 1. Idempotency check
    const existingProcessed = await ProcessedChange.findOne({ userId, changeId }).lean();
    if (existingProcessed) {
      const stored = existingProcessed.result;
      results.push({
        changeId,
        status: 'duplicate',
        ...(stored.note ? { note: stored.note } : { serverNote: stored.serverNote }),
      });
      continue;
    }

    // 2. Load current note
    const existingNote = await Note.findOne({ userId, noteId });
    let result;

    // 3. Create new note
    if (!existingNote && type === 'upsert' && baseVersion === 0) {
      const seq = await nextUserSeq(userId);
      try {
        const created = await Note.create({
          userId,
          noteId,
          title: fields.title ?? '',
          content: fields.content ?? '',
          color: fields.color ?? 'none',
          pinned: fields.pinned ?? false,
          version: 1,
          deleted: false,
          seq,
          updatedBy: deviceId,
        });
        const note = serializeNote(created);
        result = { changeId, status: 'applied', note };
        anyApplied = true;
        latestSeq = seq;
      } catch (err) {
        if (err.code === 11000) {
          // Concurrent create race: re-read and treat as conflict
          const raceNote = await Note.findOne({ userId, noteId }).lean();
          result = { changeId, status: 'conflict', serverNote: serializeNote(raceNote) };
        } else {
          throw err;
        }
      }
    }
    // 4. Update or delete existing note at matching version
    else if (existingNote && baseVersion === existingNote.version) {
      const seq = await nextUserSeq(userId);
      const updateSet =
        type === 'delete'
          ? { deleted: true, seq, updatedBy: deviceId }
          : {
              title: fields.title ?? '',
              content: fields.content ?? '',
              color: fields.color ?? 'none',
              pinned: fields.pinned ?? false,
              deleted: false,
              seq,
              updatedBy: deviceId,
            };

      const updated = await Note.findOneAndUpdate(
        { userId, noteId, version: baseVersion },
        { $set: updateSet, $inc: { version: 1 } },
        { new: true }
      );

      if (updated) {
        const note = serializeNote(updated);
        result = { changeId, status: 'applied', note };
        anyApplied = true;
        latestSeq = seq;
      } else {
        // Concurrent write won the race
        const raceNote = await Note.findOne({ userId, noteId }).lean();
        result = { changeId, status: 'conflict', serverNote: serializeNote(raceNote) };
      }
    }
    // 5. Conflict (stale baseVersion, edit vs delete, create of existing id, etc.)
    else {
      result = {
        changeId,
        status: 'conflict',
        serverNote: serializeNote(existingNote),
      };
    }

    await saveProcessedChange(userId, changeId, result);
    results.push(result);
  }

  const user = await User.findById(userId).select('seq').lean();
  const cursor = user?.seq ?? latestSeq;

  if (anyApplied) {
    sseService.notify(userId, { seq: cursor, originDeviceId: deviceId });
  }

  return { results, cursor };
}

export async function pullChanges(userId, since, limit) {
  const docs = await Note.find({ userId, seq: { $gt: since } })
    .sort({ seq: 1 })
    .limit(limit + 1)
    .lean();

  const hasMore = docs.length > limit;
  const sliced = hasMore ? docs.slice(0, limit) : docs;
  const notes = sliced.map(serializeNote);
  const cursor = notes.length > 0 ? notes[notes.length - 1].seq : since;

  return { notes, cursor, hasMore };
}
