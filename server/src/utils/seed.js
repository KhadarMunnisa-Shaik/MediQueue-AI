import bcrypt from 'bcrypt';
import prisma from './prisma.js';

async function seed() {
  console.log('--- Starting MediQueue AI Seed Script ---');

  const adminSeedPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminSeedPassword) {
    throw new Error(
      'SEED_ADMIN_PASSWORD must be configured before running the seed script.'
    );
  }

  // 1. Create or ensure Hospital
  const hospital = await prisma.hospital.upsert({
    where: { code: 'MQ-METRO' },
    update: {},
    create: {
      name: 'Metro City Super Specialty Hospital',
      code: 'MQ-METRO',
      address: '742 Healthcare Boulevard, Tech City',
      phone: '+91-9876543210',
    },
  });
  console.log(`[Seed] Hospital ready: ${hospital.name} (${hospital.code})`);

  // 2. Create Departments
  const cardiology = await prisma.department.upsert({
    where: {
      hospitalId_code: {
        hospitalId: hospital.id,
        code: 'CARD',
      },
    },
    update: {},
    create: {
      hospitalId: hospital.id,
      name: 'Cardiology',
      code: 'CARD',
      description: 'Heart and cardiovascular system care',
      avgConsultMinutes: 20,
    },
  });

  const generalMedicine = await prisma.department.upsert({
    where: {
      hospitalId_code: {
        hospitalId: hospital.id,
        code: 'GEN',
      },
    },
    update: {},
    create: {
      hospitalId: hospital.id,
      name: 'General Medicine',
      code: 'GEN',
      description: 'Primary comprehensive adult care',
      avgConsultMinutes: 15,
    },
  });

  const orthopedics = await prisma.department.upsert({
    where: {
      hospitalId_code: {
        hospitalId: hospital.id,
        code: 'ORTHO',
      },
    },
    update: {},
    create: {
      hospitalId: hospital.id,
      name: 'Orthopedics',
      code: 'ORTHO',
      description: 'Bones, joints, and musculoskeletal care',
      avgConsultMinutes: 15,
    },
  });
  console.log('[Seed] Departments ready: Cardiology, General Medicine, Orthopedics');

  // 3. Create Sample Doctors
  const doc1 = await prisma.doctor.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      hospitalId: hospital.id,
      departmentId: generalMedicine.id,
      fullName: 'Dr. Sarah Jenkins',
      qualification: 'MBBS, MD (Internal Medicine)',
      specialization: 'Internal Medicine & Chronic Care',
      roomNumber: 'OPD-101',
      avgConsultMinutes: 15,
      status: 'AVAILABLE',
    },
  });

  const doc2 = await prisma.doctor.upsert({
    where: { id: '00000000-0000-0000-0000-000000000002' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000002',
      hospitalId: hospital.id,
      departmentId: cardiology.id,
      fullName: 'Dr. Rajesh Rao',
      qualification: 'MBBS, DM (Cardiology)',
      specialization: 'Interventional Cardiology',
      roomNumber: 'OPD-204',
      avgConsultMinutes: 20,
      status: 'AVAILABLE',
    },
  });
  console.log('[Seed] Doctors ready: Dr. Sarah Jenkins, Dr. Rajesh Rao');

  // 4. Create Initial Administrator Account
  const adminPassword = await bcrypt.hash(adminSeedPassword, 10);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@mediqueue.ai' },
    update: {},
    create: {
      email: 'admin@mediqueue.ai',
      password: adminPassword,
      fullName: 'System Medical Administrator',
      phone: '+91-9999988888',
      role: 'ADMIN',
      hospitalId: hospital.id,
    },
  });
  console.log(`[Seed] Administrator provisioned: ${adminUser.email}`);
  console.log('--- Seed process completed successfully ---');
}

seed()
  .catch((e) => {
    console.error('[Seed Error]:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
