import { Request, Response } from 'express';
import { auctionService } from '../services';

export const createAuction = async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      totalItems,
      itemsPerRound,
      firstRoundDuration,
      roundDuration,
      antiSnipeSeconds,
      minBidAmount,
      startTime
    } = req.body;

    if (!title || !totalItems || !itemsPerRound) {
      return res.status(400).json({ 
        error: 'title, totalItems, and itemsPerRound are required' 
      });
    }

    const auction = await auctionService.createAuction({
      title,
      description,
      totalItems,
      itemsPerRound,
      firstRoundDuration,
      roundDuration,
      antiSnipeSeconds,
      minBidAmount,
      startTime: startTime ? new Date(startTime) : undefined
    });

    res.status(201).json(auction);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getAuction = async (req: Request, res: Response) => {
  try {
    const auction = await auctionService.getAuctionById(req.params.id);
    if (!auction) {
      return res.status(404).json({ error: 'Auction not found' });
    }
    res.json(auction);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getAllAuctions = async (req: Request, res: Response) => {
  try {
    const auctions = await auctionService.getAllAuctions();
    res.json(auctions);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getLeaderboard = async (req: Request, res: Response) => {
  try {
    const leaderboard = await auctionService.getLeaderboard(req.params.id);
    res.json(leaderboard);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const placeBid = async (req: Request, res: Response) => {
  try {
    const { userId, amount } = req.body;
    
    if (!userId || !amount) {
      return res.status(400).json({ error: 'userId and amount are required' });
    }

    const bid = await auctionService.placeBid(req.params.id, userId, amount);
    res.status(201).json(bid);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const increaseBid = async (req: Request, res: Response) => {
  try {
    const { newAmount } = req.body;
    
    if (!newAmount) {
      return res.status(400).json({ error: 'newAmount is required' });
    }

    const bid = await auctionService.increaseBid(req.params.id, newAmount);
    res.json(bid);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getUserBids = async (req: Request, res: Response) => {
  try {
    const { auctionId } = req.query;
    const bids = await auctionService.getUserBids(
      req.params.userId,
      auctionId as string | undefined
    );
    res.json(bids);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
