import { Router } from 'express';
import * as userController from '../controllers/userController';
import * as auctionController from '../controllers/auctionController';

const router = Router();

// User routes
router.post('/users', userController.createUser);
router.get('/users', userController.getAllUsers);
router.get('/users/:id', userController.getUser);
router.post('/users/:id/deposit', userController.deposit);
router.get('/users/:userId/bids', auctionController.getUserBids);

// Auction routes
router.post('/auctions', auctionController.createAuction);
router.get('/auctions', auctionController.getAllAuctions);
router.get('/auctions/:id', auctionController.getAuction);
router.get('/auctions/:id/leaderboard', auctionController.getLeaderboard);
router.post('/auctions/:id/bids', auctionController.placeBid);

// Bid routes
router.put('/bids/:id', auctionController.increaseBid);

export default router;
