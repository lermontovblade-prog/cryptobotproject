import mongoose, { Document, Schema } from 'mongoose';

export type TransactionType = 'deposit' | 'lock' | 'unlock' | 'deduct' | 'refund';

export interface ITransaction extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  type: TransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  lockedBefore: number;
  lockedAfter: number;
  reference: string;
  referenceId: mongoose.Types.ObjectId | null;
  createdAt: Date;
}

const transactionSchema = new Schema<ITransaction>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['deposit', 'lock', 'unlock', 'deduct', 'refund'], required: true },
  amount: { type: Number, required: true },
  balanceBefore: { type: Number, required: true },
  balanceAfter: { type: Number, required: true },
  lockedBefore: { type: Number, required: true },
  lockedAfter: { type: Number, required: true },
  reference: { type: String, required: true },
  referenceId: { type: Schema.Types.ObjectId, default: null },
  createdAt: { type: Date, default: Date.now }
});

transactionSchema.index({ userId: 1, createdAt: -1 });

export const Transaction = mongoose.model<ITransaction>('Transaction', transactionSchema);
