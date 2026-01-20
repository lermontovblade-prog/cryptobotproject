# API Examples

## Создание пользователя

```bash
curl -X POST http://localhost:4000/api/users \
  -H "Content-Type: application/json" \
  -d '{"username": "alice"}'
```

Response:
```json
{
  "_id": "...",
  "username": "alice",
  "balance": 0,
  "lockedBalance": 0
}
```

## Пополнение баланса

```bash
curl -X POST http://localhost:4000/api/users/{userId}/deposit \
  -H "Content-Type: application/json" \
  -d '{"amount": 1000}'
```

## Создание аукциона

```bash
curl -X POST http://localhost:4000/api/auctions \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Limited Edition Gift",
    "totalItems": 100,
    "itemsPerRound": 10,
    "firstRoundDuration": 3600,
    "roundDuration": 300,
    "antiSnipeSeconds": 30
  }'
```

Response:
```json
{
  "_id": "...",
  "title": "Limited Edition Gift",
  "totalItems": 100,
  "itemsPerRound": 10,
  "totalRounds": 10,
  "currentRound": 1,
  "status": "active",
  "rounds": [
    {
      "roundNumber": 1,
      "startTime": "...",
      "endTime": "...",
      "itemsCount": 10,
      "status": "active",
      "winners": []
    },
    ...
  ]
}
```

## Размещение ставки

```bash
curl -X POST http://localhost:4000/api/auctions/{auctionId}/bids \
  -H "Content-Type: application/json" \
  -d '{"userId": "...", "amount": 100}'
```

Response:
```json
{
  "_id": "...",
  "auctionId": "...",
  "userId": "...",
  "amount": 100,
  "roundPlaced": 1,
  "status": "active"
}
```

## Повышение ставки

```bash
curl -X PUT http://localhost:4000/api/bids/{bidId} \
  -H "Content-Type: application/json" \
  -d '{"newAmount": 150}'
```

## Получение лидерборда

```bash
curl http://localhost:4000/api/auctions/{auctionId}/leaderboard
```

Response:
```json
[
  {
    "_id": "...",
    "userId": {"_id": "...", "username": "alice"},
    "amount": 150,
    "status": "active"
  },
  {
    "_id": "...",
    "userId": {"_id": "...", "username": "bob"},
    "amount": 100,
    "status": "active"
  }
]
```

## Получение деталей аукциона

```bash
curl http://localhost:4000/api/auctions/{auctionId}
```

## Получение ставок пользователя

```bash
curl http://localhost:4000/api/users/{userId}/bids
```
