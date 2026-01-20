import mongoose from 'mongoose';
import { Auction, IAuction, Bid, IBid } from '../models';
import { userService } from './UserService';

interface CreateAuctionParams {
  title: string;
  description?: string;
  totalItems: number;
  itemsPerRound: number;
  firstRoundDuration?: number;
  roundDuration?: number;
  antiSnipeSeconds?: number;
  minBidAmount?: number;
  startTime?: Date;
}

export class AuctionService {
  
  async createAuction(params: CreateAuctionParams): Promise<IAuction> {
    const totalRounds = Math.ceil(params.totalItems / params.itemsPerRound);
    
    const auction = new Auction({
      title: params.title,
      description: params.description || '',
      totalItems: params.totalItems,
      itemsPerRound: params.itemsPerRound,
      totalRounds,
      firstRoundDuration: params.firstRoundDuration || 3600, // 1 hour default
      roundDuration: params.roundDuration || 300, // 5 min default
      antiSnipeSeconds: params.antiSnipeSeconds || 30,
      minBidAmount: params.minBidAmount || 1,
      status: 'pending',
      startTime: params.startTime || new Date(),
      rounds: []
    });

    // генерим раунды заранее
    let currentTime = new Date(auction.startTime);
    let itemsRemaining = params.totalItems;

    for (let i = 1; i <= totalRounds; i++) {
      const duration = i === 1 ? auction.firstRoundDuration : auction.roundDuration;
      const itemsInRound = Math.min(params.itemsPerRound, itemsRemaining);
      
      const roundEndTime = new Date(currentTime.getTime() + duration * 1000);
      
      auction.rounds.push({
        roundNumber: i,
        startTime: new Date(currentTime),
        endTime: roundEndTime,
        itemsCount: itemsInRound,
        status: i === 1 ? 'active' : 'pending',
        winners: []
      });

      currentTime = roundEndTime;
      itemsRemaining -= itemsInRound;
    }

    auction.status = 'active';
    return auction.save();
  }

  async getAuctionById(auctionId: string): Promise<IAuction | null> {
    return Auction.findById(auctionId);
  }

  async getAllAuctions(): Promise<IAuction[]> {
    return Auction.find().sort({ createdAt: -1 });
  }

  async getActiveAuctions(): Promise<IAuction[]> {
    return Auction.find({ status: 'active' });
  }

  async getLeaderboard(auctionId: string): Promise<IBid[]> {
    // сортируем по сумме desc, при равенстве - кто раньше поставил
    return Bid.find({ auctionId, status: 'active' })
      .sort({ amount: -1, createdAt: 1 })
      .populate('userId', 'username');
  }

  async placeBid(auctionId: string, userId: string, amount: number): Promise<IBid> {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const auction = await Auction.findById(auctionId).session(session);
      if (!auction) throw new Error('Auction not found');
      if (auction.status !== 'active') throw new Error('Auction is not active');

      const currentRound = auction.rounds.find(r => r.status === 'active');
      if (!currentRound) throw new Error('No active round');

      if (amount < auction.minBidAmount) {
        throw new Error(`Minimum bid is ${auction.minBidAmount}`);
      }

      // блокируем деньги на балансе
      await userService.lockFunds(
        userId,
        amount,
        'bid_lock',
        new mongoose.Types.ObjectId(),
        session
      );

      const bid = new Bid({
        auctionId: auction._id,
        userId: userId,
        amount,
        roundPlaced: currentRound.roundNumber,
        status: 'active'
      });

      // anti-sniping - продлеваем раунд если ставка в последние N секунд
      const now = new Date();
      const timeToEnd = currentRound.endTime.getTime() - now.getTime();
      
      if (timeToEnd > 0 && timeToEnd <= auction.antiSnipeSeconds * 1000) {
        currentRound.endTime = new Date(now.getTime() + auction.antiSnipeSeconds * 1000);
        await auction.save({ session });
      }

      await bid.save({ session });
      await session.commitTransaction();

      return bid;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async increaseBid(bidId: string, newAmount: number): Promise<IBid> {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const bid = await Bid.findById(bidId).session(session);
      if (!bid) throw new Error('Bid not found');
      if (bid.status !== 'active') throw new Error('Bid is not active');

      const auction = await Auction.findById(bid.auctionId).session(session);
      if (!auction) throw new Error('Auction not found');
      if (auction.status !== 'active') throw new Error('Auction is not active');

      if (newAmount <= bid.amount) {
        throw new Error('New amount must be greater than current bid');
      }

      const diff = newAmount - bid.amount;

      // доблокируем разницу
      await userService.lockFunds(
        bid.userId.toString(),
        diff,
        'bid_increase',
        bid._id,
        session
      );

      bid.amount = newAmount;
      bid.updatedAt = new Date();

      // anti-sniping
      const currentRound = auction.rounds.find(r => r.status === 'active');
      if (currentRound) {
        const now = new Date();
        const timeToEnd = currentRound.endTime.getTime() - now.getTime();
        
        if (timeToEnd > 0 && timeToEnd <= auction.antiSnipeSeconds * 1000) {
          currentRound.endTime = new Date(now.getTime() + auction.antiSnipeSeconds * 1000);
          await auction.save({ session });
        }
      }

      await bid.save({ session });
      await session.commitTransaction();

      return bid;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  // вызывается из RoundProcessor когда раунд заканчивается
  async processRoundEnd(auctionId: string): Promise<void> {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const auction = await Auction.findById(auctionId).session(session);
      if (!auction || auction.status !== 'active') return;

      const currentRound = auction.rounds.find(r => r.status === 'active');
      if (!currentRound) return;

      const now = new Date();
      if (currentRound.endTime > now) return; // еще не время

      // берем топ ставки
      const activeBids = await Bid.find({ auctionId, status: 'active' })
        .sort({ amount: -1, createdAt: 1 })
        .session(session);

      const winnersCount = currentRound.itemsCount;
      const winners = activeBids.slice(0, winnersCount);
      const losers = activeBids.slice(winnersCount);

      // считаем с какого номера начинаются товары в этом раунде
      let itemNumberStart = 1;
      for (let i = 0; i < currentRound.roundNumber - 1; i++) {
        itemNumberStart += auction.rounds[i].itemsCount;
      }

      // обрабатываем победителей
      for (let i = 0; i < winners.length; i++) {
        const bid = winners[i];
        bid.status = 'won';
        bid.roundWon = currentRound.roundNumber;
        bid.itemNumber = itemNumberStart + i;
        
        // списываем заблокированные деньги
        await userService.unlockAndDeduct(
          bid.userId.toString(),
          bid.amount,
          'bid_won',
          bid._id,
          session
        );
        
        await bid.save({ session });
        currentRound.winners.push(bid._id);
      }

      // проигравшие остаются active - переносятся в след раунд
      for (const bid of losers) {
        // ничего не делаем, они уже active
        await bid.save({ session });
      }

      currentRound.status = 'completed';

      // проверяем есть ли следующий раунд
      const nextRound = auction.rounds.find(r => r.roundNumber === currentRound.roundNumber + 1);
      
      if (nextRound) {
        nextRound.status = 'active';
        nextRound.startTime = now;
        nextRound.endTime = new Date(now.getTime() + auction.roundDuration * 1000);
        auction.currentRound = nextRound.roundNumber;
      } else {
        // аукцион завершен, возвращаем оставшиеся ставки
        auction.status = 'completed';
        
        const remainingBids = await Bid.find({ auctionId, status: 'active' }).session(session);

        for (const bid of remainingBids) {
          bid.status = 'refunded';
          await userService.refundLocked(
            bid.userId.toString(),
            bid.amount,
            'auction_end_refund',
            bid._id,
            session
          );
          await bid.save({ session });
        }
      }

      await auction.save({ session });
      await session.commitTransaction();
    } catch (error) {
      await session.abortTransaction();
      console.error('Error processing round:', error);
      throw error;
    } finally {
      session.endSession();
    }
  }

  async getUserBids(userId: string, auctionId?: string): Promise<IBid[]> {
    const query: any = { userId };
    if (auctionId) query.auctionId = auctionId;
    
    return Bid.find(query)
      .populate('auctionId', 'title')
      .sort({ createdAt: -1 });
  }
}

export const auctionService = new AuctionService();
