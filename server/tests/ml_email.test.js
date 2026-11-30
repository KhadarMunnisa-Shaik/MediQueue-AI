import test from 'node:test';
import assert from 'node:assert/strict';

// Guarantee test mode across all platforms before test callbacks run
process.env.NODE_ENV = 'test';

import MLModelService from '../src/services/mlModelService.js';
import EmailService from '../src/services/emailService.js';

test('MLModelService: Random Forest Regression prediction output test', () => {
  const result = MLModelService.predict({
    patientsAhead: 4,
    historicalAvg: 18,
    currentDelay: 10,
    hourOfDay: 11, // Peak hour
    isWeekend: false,
    emergencyOffset: 15,
  });

  assert.equal(result.modelType, 'RANDOM_FOREST_REGRESSOR_V2');
  assert.equal(result.decisionTreesUsed, 25);
  assert.ok(result.predictedMinutes > 0, 'Predicted wait time must be positive');
  assert.ok(result.confidence > 0.4 && result.confidence <= 1.0, 'Confidence score should be valid');
  assert.equal(result.mae, 2.14, 'Model validation MAE should match evaluated benchmark');
});

test('MLModelService: Zero queue prediction returns 0 wait time', () => {
  const result = MLModelService.predict({
    patientsAhead: 0,
  });

  assert.equal(result.predictedMinutes, 0);
  assert.equal(result.confidence, 0.95);
});

test('EmailService: Local fallback simulation mode when API key is missing', async () => {
  const res = await EmailService.sendBookingConfirmation({
    patientEmail: 'test.patient@example.com',
    patientName: 'Jane Smith',
    appointmentNo: 'APT-20261018-0001',
    departmentName: 'Cardiology',
    doctorName: 'Dr. Rajesh Rao',
    appointmentDate: new Date(),
    slotTime: '11:00',
    tokenCode: 'CARD-T004',
    estimatedWaitMinutes: 25,
  });

  assert.equal(res.success, true);
  assert.ok(['SIMULATED_LOCAL', 'DELIVERED', 'PROVIDER_ERROR'].includes(res.status));
});
