import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  username: string;
  balance: number;
  lockedBalance: number;
  createdAt: Date;
}

const userSchema = new Schema<IUser>({
  username: { type: String, required: true, unique: true },
  balance: { type: Number, default: 0, min: 0 },
  lockedBalance: { type: Number, default: 0, min: 0 },
  createdAt: { type: Date, default: Date.now }
});

userSchema.index({ username: 1 });

export const User = mongoose.model<IUser>('User', userSchema);
