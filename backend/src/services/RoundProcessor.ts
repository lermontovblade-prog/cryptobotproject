import { Auction } from '../models';
import { auctionService } from './AuctionService';

export class RoundProcessor {
  private intervalId: NodeJS.Timeout | null = null;
  private isProcessing = false;

  start(intervalMs: number = 1000): void {
    if (this.intervalId) return;

    this.intervalId = setInterval(async () => {
      if (this.isProcessing) return;
      
      this.isProcessing = true;
      try {
        await this.processActiveAuctions();
      } catch (error) {
        console.error('Round processor error:', error);
      } finally {
        this.isProcessing = false;
      }
    }, intervalMs);

    console.log('Round processor started');
  }

  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('Round processor stopped');
    }
  }

  private async processActiveAuctions(): Promise<void> {
    const activeAuctions = await Auction.find({ 
      status: 'active',
      'rounds.status': 'active'
    });

    const now = new Date();

    for (const auction of activeAuctions) {
      const activeRound = auction.rounds.find(r => r.status === 'active');
      
      if (activeRound && activeRound.endTime <= now) {
        try {
          await auctionService.processRoundEnd(auction._id.toString());
          console.log(`Processed round ${activeRound.roundNumber} for auction ${auction._id}`);
        } catch (error) {
          console.error(`Error processing auction ${auction._id}:`, error);
        }
      }
    }
  }
}

export const roundProcessor = new RoundProcessor();
