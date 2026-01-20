import { api } from './api';

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runAntiSnipeTest() {
  console.log('=== Anti-Snipe Test ===\n');
  
  // Create auction with 10 second anti-snipe window
  const auction = await api.createAuction({
    title: 'Anti-Snipe Test',
    totalItems: 2,
    itemsPerRound: 1,
    firstRoundDuration: 15, // 15 seconds first round
    roundDuration: 10,
    antiSnipeSeconds: 5 // 5 second anti-snipe window
  });
  console.log(`Created auction: ${auction._id}`);
  
  // Create test users
  const user1 = await api.createUser(`snipe_test_${Date.now()}_1`);
  const user2 = await api.createUser(`snipe_test_${Date.now()}_2`);
  await api.deposit(user1._id, 1000);
  await api.deposit(user2._id, 1000);
  console.log('Created test users');
  
  // Initial bid
  await api.placeBid(auction._id, user1.id, 100);
  console.log('User1 placed initial bid: 100⭐');
  
  // Wait until near end of round
  let auctionState = await api.getAuction(auction._id);
  let activeRound = auctionState.rounds.find((r: any) => r.status === 'active');
  
  if (!activeRound) {
    console.log('No active round found');
    return;
  }
  
  const originalEndTime = new Date(activeRound.endTime).getTime();
  console.log(`Original round end: ${new Date(originalEndTime).toISOString()}`);
  
  // Wait until 3 seconds before end (within anti-snipe window)
  const waitTime = originalEndTime - Date.now() - 3000;
  if (waitTime > 0) {
    console.log(`Waiting ${Math.round(waitTime/1000)}s until anti-snipe window...`);
    await sleep(waitTime);
  }
  
  // Place snipe bid
  console.log('\nPlacing snipe bid in last 3 seconds...');
  await api.placeBid(auction._id, user2._id, 150);
  console.log('User2 placed snipe bid: 150⭐');
  
  // Check if time was extended
  auctionState = await api.getAuction(auction._id);
  activeRound = auctionState.rounds.find((r: any) => r.status === 'active');
  
  if (activeRound) {
    const newEndTime = new Date(activeRound.endTime).getTime();
    const extension = newEndTime - originalEndTime;
    
    console.log(`\nNew round end: ${new Date(newEndTime).toISOString()}`);
    console.log(`Time extended by: ${extension}ms`);
    
    if (extension > 0) {
      console.log('✓ Anti-snipe mechanism working correctly!');
    } else {
      console.log('✗ Anti-snipe did not extend time');
    }
  }
  
  // Wait for round to complete
  console.log('\nWaiting for round to complete...');
  await sleep(10000);
  
  // Check final state
  auctionState = await api.getAuction(auction._id);
  const completedRound = auctionState.rounds.find((r: any) => r.roundNumber === 1);
  
  console.log(`\nRound 1 status: ${completedRound?.status}`);
  console.log(`Winners: ${completedRound?.winners?.length || 0}`);
  
  // Check user balances
  const finalUser1 = await api.getUser(user1._id);
  const finalUser2 = await api.getUser(user2._id);
  
  console.log(`\nUser1 balance: ${finalUser1.balance}, locked: ${finalUser1.lockedBalance}`);
  console.log(`User2 balance: ${finalUser2.balance}, locked: ${finalUser2.lockedBalance}`);
  
  console.log('\n=== Anti-Snipe Test Complete ===');
}

runAntiSnipeTest().catch(console.error);
