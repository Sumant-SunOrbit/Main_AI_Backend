import mongoose from 'mongoose';

const sopFileSchema = new mongoose.Schema({
  filename: { type: String, required: true },
  contentType: { type: String, required: true }, // e.g., 'application/pdf'
  data: { type: Buffer, required: true }, // The actual file data
  size: { type: Number, required: true },
  uploadedAt: { type: Date, default: Date.now }
});

const SOPFile = mongoose.model('SOPFile', sopFileSchema);
export default SOPFile;