import test from 'node:test';
import assert from 'node:assert/strict';
import { generateToken, verifyToken } from '../src/middleware/auth.js';
import PredictionService from '../src/services/predictionService.js';

test('Security: JWT token generation and verification test', () => {
  const payload = { id: 'usr-123', email: 'test@mediqueue.ai', role: 'ADMIN' };
  const token = generateToken(payload);
  assert.ok(token, 'Token must be generated');

  const decoded = verifyToken(token);
  assert.equal(decoded.id, 'usr-123');
  assert.equal(decoded.email, 'test@mediqueue.ai');
  assert.equal(decoded.role, 'ADMIN');
});

test('Prediction Engine: Position 0 wait time test', async () => {
  const result = await PredictionService.calculateWaitTime({
    doctorId: 'non-existent-doc-id',
    position: 0,
  });

  assert.equal(result.estimatedWaitMinutes, 0, 'Wait time for position 0 or next patient should be 0');
  assert.equal(result.patientsAhead, 0);
  assert.ok(result.confidenceScore > 0.8);
});

test('Prediction Engine: Fallback calculation test when doctor not in DB', async () => {
  const result = await PredictionService.calculateWaitTime({
    doctorId: 'fallback-unknown-id',
    position: 3,
  });

  // Position 3 means 2 patients ahead -> 2 * 15m = 30m or 3 * 15m depending on fallback
  assert.ok(result.estimatedWaitMinutes >= 30, 'Should estimate positive fallback minutes');
  assert.equal(result.patientsAhead, 2);
  assert.ok(result.calculationBasis.includes('Fallback') || result.calculationBasis.includes('Error fallback'));
});
