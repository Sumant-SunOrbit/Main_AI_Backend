import mongoose from 'mongoose';

const credentialSchema = new mongoose.Schema({
  service: { type: String, required: true, default: 'GEMINI' }, // e.g., 'GEMINI', 'OPENAI'
  apiKey: { type: String, required: true, unique: true },
  isActive: { type: Boolean, default: true },
  usageCount: { type: Number, default: 0 },
  lastUsed: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

const Credential = mongoose.model('Credential', credentialSchema);
export default Credential;