import { api } from './api';

const NUM_USERS = 50;
const CONCURRENT_BIDS = 20;
const INITIAL_BALANCE = 10000;

interface TestUser {
  id: string;
  username: string;
  initialBalance: number;
}

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function createTestUsers(): Promise<TestUser[]> {
  console.log(`Creating ${NUM_USERS} test users...`);
  const users: TestUser[] = [];
  
  const promises = Array.from({ length: NUM_USERS }, async (_, i) => {
    const username = `loadtest_${Date.now()}_${i}`;
    const user = await api.createUser(username);
    await api.deposit(user._id, INITIAL_BALANCE);
    return { id: user._id, username, initialBalance: INITIAL_BALANCE };
  });
  
  const results = await Promise.allSettled(promises);
  for (const result of results) {
    if (result.status === 'fulfilled') {
      users.push(result.value);
    }
  }
  
  console.log(`Created ${users.length} users`);
  return users;
}

async function runConcurrentBidsTest(auctionId: string, users: TestUser[]) {
  console.log(`\n=== Concurrent Bids Test ===`);
  console.log(`Sending ${CONCURRENT_BIDS} concurrent bids...`);
  
  const startTime = Date.now();
  
  const bidPromises = users.slice(0, CONCURRENT_BIDS).map((user, i) => 
    api.placeBid(auctionId, user.id, 100 + i * 10)
      .then(() => ({ success: true, user: user.username }))
      .catch(e => ({ success: false, user: user.username, error: e.message }))
  );
  
  const results = await Promise.all(bidPromises);
  const elapsed = Date.now() - startTime;
  
  const successful = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success);
  
  console.log(`Completed in ${elapsed}ms`);
  console.log(`Successful: ${successful}/${CONCURRENT_BIDS}`);
  
  if (failed.length > 0) {
    console.log('Failures:', failed.map(f => `${f.user}: ${(f as any).error}`).join(', '));
  }
  
  return { successful, failed: failed.length, elapsed };
}

async function verifyFinancialIntegrity(users: TestUser[]) {
  console.log(`\n=== Financial Integrity Check ===`);
  
  let totalInitial = 0;
  let totalCurrent = 0;
  let totalLocked = 0;
  let issues: string[] = [];
  
  for (const testUser of users) {
    const user = await api.getUser(testUser.id);
    totalInitial += testUser.initialBalance;
    totalCurrent += user.balance;
    totalLocked += user.lockedBalance;
    
    // Check for negative balances
    if (user.balance < 0) {
      issues.push(`${testUser.username} has negative balance: ${user.balance}`);
    }
    if (user.lockedBalance < 0) {
      issues.push(`${testUser.username} has negative locked balance: ${user.lockedBalance}`);
    }
  }
  
  console.log(`Total initial: ${totalInitial}`);
  console.log(`Total current (balance + locked): ${totalCurrent + totalLocked}`);
  console.log(`Difference: ${totalInitial - (totalCurrent + totalLocked)}`);
  
  if (issues.length > 0) {
    console.log('Issues found:');
    issues.forEach(i => console.log(`  - ${i}`));
  } else {
    console.log('✓ No financial integrity issues found');
  }
  
  return { totalInitial, totalCurrent, totalLocked, issues };
}

async function runFullTest() {
  console.log('=== Auction Load Test ===\n');
  
  // Create test auction with short rounds
  console.log('Creating test auction...');
  const auction = await api.createAuction({
    title: 'Load Test Auction',
    totalItems: 20,
    itemsPerRound: 5,
    firstRoundDuration: 20,
    roundDuration: 10,
    antiSnipeSeconds: 3
  });
  console.log(`Auction created: ${auction._id}`);
  
  // Create users
  const users = await createTestUsers();
  
  // Run concurrent bids test
  await runConcurrentBidsTest(auction._id, users);
  
  // Wait for some rounds to complete
  console.log('\nWaiting for rounds to process...');
  await sleep(35000);
  
  // Check auction state
  const finalAuction = await api.getAuction(auction._id);
  console.log(`\nAuction status: ${finalAuction.status}`);
  console.log(`Current round: ${finalAuction.currentRound}/${finalAuction.totalRounds}`);
  
  // Verify financial integrity
  await verifyFinancialIntegrity(users);
  
  // Get leaderboard
  const leaderboard = await api.getLeaderboard(auction._id);
  console.log(`\nActive bids: ${leaderboard.length}`);
  
  console.log('\n=== Test Complete ===');
}

runFullTest().catch(console.error);
