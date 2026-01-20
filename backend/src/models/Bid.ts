import mongoose, { Document, Schema } from 'mongoose';

export type BidStatus = 'active' | 'won' | 'refunded' | 'carried_over';

export interface IBid extends Document {
  _id: mongoose.Types.ObjectId;
  auctionId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  amount: number;
  roundPlaced: number;
  roundWon: number | null;
  itemNumber: number | null;
  status: BidStatus;
  createdAt: Date;
  updatedAt: Date;
}

const bidSchema = new Schema<IBid>({
  auctionId: { type: Schema.Types.ObjectId, ref: 'Auction', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true, min: 1 },
  roundPlaced: { type: Number, required: true },
  roundWon: { type: Number, default: null },
  itemNumber: { type: Number, default: null },
  status: { type: String, enum: ['active', 'won', 'refunded', 'carried_over'], default: 'active' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

bidSchema.index({ auctionId: 1, status: 1 });
bidSchema.index({ auctionId: 1, amount: -1 });
bidSchema.index({ userId: 1, auctionId: 1 });

export const Bid = mongoose.model<IBid>('Bid', bidSchema);
