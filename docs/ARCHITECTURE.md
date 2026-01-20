# Архитектура системы

## Обзор

Система состоит из трёх основных компонентов:
1. **Backend** (Node.js + Express + MongoDB)
2. **Frontend** (React)
3. **Load Testing** (Node.js скрипты)

## Backend

### Модели данных

#### User
```typescript
{
  _id: ObjectId,
  username: string,
  balance: number,      // Доступный баланс
  lockedBalance: number // Заблокированный баланс (активные ставки)
}
```

#### Auction
```typescript
{
  _id: ObjectId,
  title: string,
  totalItems: number,
  itemsPerRound: number,
  totalRounds: number,
  currentRound: number,
  firstRoundDuration: number,  // секунды
  roundDuration: number,       // секунды
  antiSnipeSeconds: number,
  status: 'pending' | 'active' | 'completed',
  rounds: Round[]
}
```

#### Round (embedded in Auction)
```typescript
{
  roundNumber: number,
  startTime: Date,
  endTime: Date,
  itemsCount: number,
  status: 'pending' | 'active' | 'completed',
  winners: ObjectId[]  // ссылки на Bid
}
```

#### Bid
```typescript
{
  _id: ObjectId,
  auctionId: ObjectId,
  userId: ObjectId,
  amount: number,
  roundPlaced: number,
  roundWon: number | null,
  itemNumber: number | null,
  status: 'active' | 'won' | 'refunded'
}
```

#### Transaction (для аудита)
```typescript
{
  _id: ObjectId,
  userId: ObjectId,
  type: 'deposit' | 'lock' | 'unlock' | 'deduct' | 'refund',
  amount: number,
  balanceBefore: number,
  balanceAfter: number,
  lockedBefore: number,
  lockedAfter: number,
  reference: string,
  referenceId: ObjectId
}
```

### Сервисы

#### UserService
- Управление пользователями
- Операции с балансом (deposit, lock, unlock, deduct, refund)
- Все операции с балансом создают Transaction для аудита

#### AuctionService
- Создание аукционов с автоматической генерацией раундов
- Размещение и повышение ставок
- Обработка завершения раундов
- Anti-sniping логика

#### RoundProcessor
- Фоновый процесс, проверяющий завершение раундов каждую секунду
- Определение победителей
- Перенос проигравших ставок
- Возврат средств при завершении аукциона

## Конкурентность

### MongoDB Transactions
Все критические операции выполняются в транзакциях:
- Размещение ставки (блокировка средств + создание ставки)
- Повышение ставки (блокировка дополнительных средств + обновление ставки)
- Завершение раунда (определение победителей + списание/возврат средств)

### Требования к MongoDB
Для поддержки транзакций MongoDB должен работать в режиме replica set.
Docker Compose настроен для автоматической инициализации replica set.

## Anti-Sniping

При каждой ставке проверяется время до конца раунда:
```typescript
const timeToEnd = currentRound.endTime.getTime() - now.getTime();

if (timeToEnd > 0 && timeToEnd <= auction.antiSnipeSeconds * 1000) {
  currentRound.endTime = new Date(now.getTime() + auction.antiSnipeSeconds * 1000);
}
```

Это гарантирует, что после любой ставки в "опасной зоне" остаётся минимум `antiSnipeSeconds` секунд.

## Финансовая корректность

### Инварианты
1. `user.balance >= 0` всегда
2. `user.lockedBalance >= 0` всегда
3. Сумма всех `balance + lockedBalance` = сумма всех `deposit` - сумма всех `deduct`

### Проверки
- Перед блокировкой проверяется достаточность баланса
- Все операции атомарны (транзакции)
- Transaction log позволяет восстановить историю любого баланса

## Масштабирование (будущее)

Текущая архитектура может быть расширена:
1. **Redis** для кэширования лидерборда
2. **Message Queue** для асинхронной обработки завершения раундов
3. **Sharding** MongoDB по auctionId для горизонтального масштабирования
4. **WebSocket** для real-time обновлений вместо polling
