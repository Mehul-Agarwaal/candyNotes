import mongoose from 'mongoose';

const processedChangeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  changeId: { type: String, required: true },
  result: { type: mongoose.Schema.Types.Mixed, required: true },
  createdAt: { type: Date, default: Date.now },
});

processedChangeSchema.index({ userId: 1, changeId: 1 }, { unique: true });
processedChangeSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

export const ProcessedChange = mongoose.model('ProcessedChange', processedChangeSchema);
