import mongoose from 'mongoose';
import { User, IUser, Transaction } from '../models';

export class UserService {
  
  async createUser(username: string): Promise<IUser> {
    const user = new User({ username, balance: 0, lockedBalance: 0 });
    return user.save();
  }

  async getUserById(userId: string): Promise<IUser | null> {
    return User.findById(userId);
  }

  async getUserByUsername(username: string): Promise<IUser | null> {
    return User.findOne({ username });
  }

  // пополнение баланса
  async deposit(userId: string, amount: number, session?: mongoose.ClientSession): Promise<IUser> {
    const user = await User.findById(userId).session(session || null);
    if (!user) throw new Error('User not found');
    if (amount <= 0) throw new Error('Amount must be positive');

    const balanceBefore = user.balance;
    user.balance += amount;
    await user.save({ session });

    // логируем транзакцию для аудита
    await Transaction.create([{
      userId: user._id,
      type: 'deposit',
      amount,
      balanceBefore,
      balanceAfter: user.balance,
      lockedBefore: user.lockedBalance,
      lockedAfter: user.lockedBalance,
      reference: 'deposit'
    }], { session });

    return user;
  }

  // блокировка средств при ставке
  async lockFunds(
    userId: string,
    amount: number,
    reference: string,
    referenceId: mongoose.Types.ObjectId,
    session: mongoose.ClientSession
  ): Promise<IUser> {
    const user = await User.findById(userId).session(session);
    if (!user) throw new Error('User not found');
    if (user.balance < amount) throw new Error('Insufficient balance');

    const balanceBefore = user.balance;
    const lockedBefore = user.lockedBalance;

    user.balance -= amount;
    user.lockedBalance += amount;
    await user.save({ session });

    await Transaction.create([{
      userId: user._id,
      type: 'lock',
      amount,
      balanceBefore,
      balanceAfter: user.balance,
      lockedBefore,
      lockedAfter: user.lockedBalance,
      reference,
      referenceId
    }], { session });

    return user;
  }

  // списание при победе - деньги уходят из locked
  async unlockAndDeduct(
    userId: string,
    amount: number,
    reference: string,
    referenceId: mongoose.Types.ObjectId,
    session: mongoose.ClientSession
  ): Promise<IUser> {
    const user = await User.findById(userId).session(session);
    if (!user) throw new Error('User not found');
    if (user.lockedBalance < amount) throw new Error('Insufficient locked balance');

    const lockedBefore = user.lockedBalance;
    user.lockedBalance -= amount;
    await user.save({ session });

    await Transaction.create([{
      userId: user._id,
      type: 'deduct',
      amount,
      balanceBefore: user.balance,
      balanceAfter: user.balance,
      lockedBefore,
      lockedAfter: user.lockedBalance,
      reference,
      referenceId
    }], { session });

    return user;
  }

  // возврат заблокированных средств
  async refundLocked(
    userId: string,
    amount: number,
    reference: string,
    referenceId: mongoose.Types.ObjectId,
    session: mongoose.ClientSession
  ): Promise<IUser> {
    const user = await User.findById(userId).session(session);
    if (!user) throw new Error('User not found');
    if (user.lockedBalance < amount) throw new Error('Insufficient locked balance');

    const balanceBefore = user.balance;
    const lockedBefore = user.lockedBalance;

    user.balance += amount;
    user.lockedBalance -= amount;
    await user.save({ session });

    await Transaction.create([{
      userId: user._id,
      type: 'refund',
      amount,
      balanceBefore,
      balanceAfter: user.balance,
      lockedBefore,
      lockedAfter: user.lockedBalance,
      reference,
      referenceId
    }], { session });

    return user;
  }

  async getAllUsers(): Promise<IUser[]> {
    return User.find().sort({ createdAt: -1 });
  }
}

export const userService = new UserService();
