import mongoose, { Document, Schema } from 'mongoose';

export type AuctionStatus = 'pending' | 'active' | 'completed';

export interface IRound {
  roundNumber: number;
  startTime: Date;
  endTime: Date;
  itemsCount: number;
  status: 'pending' | 'active' | 'completed';
  winners: mongoose.Types.ObjectId[];
}

export interface IAuction extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  totalItems: number;
  itemsPerRound: number;
  totalRounds: number;
  currentRound: number;
  firstRoundDuration: number; // in seconds
  roundDuration: number; // in seconds
  antiSnipeSeconds: number;
  minBidAmount: number;
  status: AuctionStatus;
  rounds: IRound[];
  startTime: Date;
  createdAt: Date;
}

const roundSchema = new Schema<IRound>({
  roundNumber: { type: Number, required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  itemsCount: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'active', 'completed'], default: 'pending' },
  winners: [{ type: Schema.Types.ObjectId, ref: 'Bid' }]
});

const auctionSchema = new Schema<IAuction>({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  totalItems: { type: Number, required: true, min: 1 },
  itemsPerRound: { type: Number, required: true, min: 1 },
  totalRounds: { type: Number, required: true, min: 1 },
  currentRound: { type: Number, default: 1 },
  firstRoundDuration: { type: Number, default: 3600 }, // 1 hour
  roundDuration: { type: Number, default: 300 }, // 5 minutes
  antiSnipeSeconds: { type: Number, default: 30 },
  minBidAmount: { type: Number, default: 1 },
  status: { type: String, enum: ['pending', 'active', 'completed'], default: 'pending' },
  rounds: [roundSchema],
  startTime: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

auctionSchema.index({ status: 1 });
auctionSchema.index({ 'rounds.status': 1 });

export const Auction = mongoose.model<IAuction>('Auction', auctionSchema);
