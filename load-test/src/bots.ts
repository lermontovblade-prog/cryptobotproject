import { api } from './api';

// настройки ботов
const NUM_BOTS = 5;
const INITIAL_BALANCE = 10000;
const BID_INTERVAL_MS = 8000;
const BID_INCREMENT_MIN = 5;
const BID_INCREMENT_MAX = 30;

interface Bot {
  id: string;
  username: string;
  currentBid: number;
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function createBots(): Promise<Bot[]> {
  const bots: Bot[] = [];
  
  for (let i = 0; i < NUM_BOTS; i++) {
    const username = `bot_${Date.now()}_${i}`;
    try {
      const user = await api.createUser(username);
      await api.deposit(user._id, INITIAL_BALANCE);
      bots.push({ id: user._id, username, currentBid: 0 });
      console.log(`Created bot: ${username}`);
    } catch (e: any) {
      console.error(`Failed to create bot ${i}:`, e.message);
    }
  }
  
  return bots;
}

async function runBots(auctionId: string, bots: Bot[]) {
  console.log(`\nStarting ${bots.length} bots for auction ${auctionId}`);
  console.log('Watch at http://localhost:3000\n');
  
  while (true) {
    try {
      const auction = await api.getAuction(auctionId);
      
      if (auction.status === 'completed') {
        console.log('\nAuction completed!');
        break;
      }
      
      const activeRound = auction.rounds.find((r: any) => r.status === 'active');
      if (!activeRound) {
        await sleep(1000);
        continue;
      }
      
      // смотрим текущий лидерборд чтобы понять минимальную ставку для победы
      const leaderboard = await api.getLeaderboard(auctionId);
      const minWinningBid = leaderboard.length >= activeRound.itemsCount 
        ? leaderboard[activeRound.itemsCount - 1]?.amount || 0 
        : 0;
      
      // выбираем случайного бота
      const bot = bots[Math.floor(Math.random() * bots.length)];
      const increment = BID_INCREMENT_MIN + Math.floor(Math.random() * (BID_INCREMENT_MAX - BID_INCREMENT_MIN));
      const bidAmount = Math.max(minWinningBid + increment, bot.currentBid + increment, 10);
      
      try {
        await api.placeBid(auctionId, bot.id, bidAmount);
        bot.currentBid = bidAmount;
        console.log(`${bot.username} bid ${bidAmount} (round ${activeRound.roundNumber})`);
      } catch (e: any) {
        // игнорим ошибку если просто не хватает денег
        if (!e.message.includes('Insufficient')) {
          console.log(`${bot.username} failed: ${e.message}`);
        }
      }
      
      // ждем 8-12 секунд перед следующей ставкой
      await sleep(BID_INTERVAL_MS + Math.random() * 4000);
      
    } catch (e: any) {
      console.error('Error:', e.message);
      await sleep(2000);
    }
  }
  
  // выводим итоги
  console.log('\n=== Results ===');
  for (const bot of bots) {
    const user = await api.getUser(bot.id);
    console.log(`${bot.username}: balance=${user.balance}, locked=${user.lockedBalance}`);
  }
}

async function main() {
  const auctionId = process.argv[2];
  
  if (!auctionId) {
    console.log('Creating test auction...');
    const auction = await api.createAuction({
      title: 'Bot Test Auction',
      totalItems: 10,
      itemsPerRound: 2,
      firstRoundDuration: 60,
      roundDuration: 30,
      antiSnipeSeconds: 5
    });
    console.log(`Created auction: ${auction._id}`);
    
    const bots = await createBots();
    await runBots(auction._id, bots);
  } else {
    const bots = await createBots();
    await runBots(auctionId, bots);
  }
}

main().catch(console.error);
