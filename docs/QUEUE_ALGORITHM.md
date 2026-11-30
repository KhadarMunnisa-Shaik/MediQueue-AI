# MediQueue AI — Dynamic Queue Management & Prediction Algorithm

## 1. Concurrency-Safe Token Generation
Token collisions are prevented using PostgreSQL transaction blocks (`prisma.$transaction`) with indexed serial lookups:

```javascript
// Query the max token allocated for doctor on the current calendar date
const latestEntry = await tx.queueEntry.findFirst({
  where: { doctorId, queueDate: { gte: startOfDay, lte: endOfDay } },
  orderBy: { tokenNumber: 'desc' }
});
const tokenNumber = latestEntry ? latestEntry.tokenNumber + 1 : 1;
const tokenCode = `${deptCode}-T${String(tokenNumber).padStart(3, '0')}`;
```

## 2. Adaptive Waiting-Time Prediction Formula
Rather than displaying static numbers, MediQueue AI calculates:

$$\text{Estimated Wait} = \left(\text{Patients Ahead} \times T_{\text{avg}}\right) + T_{\text{ongoing\_rem}} + \Delta_{\text{doc}} + \Delta_{\text{emergency}}$$

Where:
- $\text{Patients Ahead}$: Active patients in states `WAITING` or `CALLED` ahead of the current token.
- $T_{\text{avg}}$: Historical average consultation duration for the doctor (default: 15–20 minutes).
- $T_{\text{ongoing\_rem}}$: Remaining duration of the currently active consultation ($\max(2, T_{\text{avg}} - \text{elapsed})$).
- $\Delta_{\text{doc}}$: Operational delay reported by the doctor/staff (e.g. ward rounds, traffic delay).
- $\Delta_{\text{emergency}}$: Queue diversion impact declared by hospital administrators for emergency trauma events.

## 3. Real-Time Event Synchronization
When a doctor status changes, emergency triage is logged, or a patient completes consultation:
1. `QueueService.recalculateQueuePositions(doctorId, queueDate)` re-orders all tokens.
2. Updates are persisted in PostgreSQL.
3. Socket.IO broadcasts `QUEUE_UPDATE` to patients in the doctor's room.
4. Notifications are dispatched to affected patient dashboards.
