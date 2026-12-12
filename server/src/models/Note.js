import mongoose from 'mongoose';

export const NOTE_COLORS = [
  'strawberry',
  'mint',
  'lemon',
  'grape',
  'orange',
  'blueberry',
  'none',
];

const noteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    noteId: { type: String, required: true },
    title: { type: String, default: '', maxlength: 200 },
    content: { type: String, default: '', maxlength: 100000 },
    color: { type: String, enum: NOTE_COLORS, default: 'none' },
    pinned: { type: Boolean, default: false },
    version: { type: Number, required: true, default: 1 },
    deleted: { type: Boolean, default: false },
    seq: { type: Number, required: true },
    updatedBy: { type: String, default: '' },
  },
  { timestamps: true }
);

noteSchema.index({ userId: 1, noteId: 1 }, { unique: true });
noteSchema.index({ userId: 1, seq: 1 });

export const Note = mongoose.model('Note', noteSchema);
