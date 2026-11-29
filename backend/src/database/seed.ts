import argon2 from 'argon2';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB } from './connection.js';
import { Employee, LeadStage } from './models/index.js';

const DEFAULT_STAGES = [
  { name: 'New', position: 0, color: '#3b82f6' },
  { name: 'Contacted', position: 1, color: '#8b5cf6' },
  { name: 'Qualified', position: 2, color: '#f59e0b' },
  { name: 'Proposal', position: 3, color: '#f97316' },
  { name: 'Won', position: 4, color: '#15803d' },
  { name: 'Lost', position: 5, color: '#b91c1c' },
];

async function seed(): Promise<void> {
  await connectDB();

  const existingAdmin = await Employee.findOne({ role: 'ADMIN' });
  if (existingAdmin) {
    console.log(`Admin already exists (${existingAdmin.email}). Skipping admin creation.`);
  } else {
    const email = env.ADMIN_EMAIL.trim().toLowerCase();
    const passwordHash = await argon2.hash(env.ADMIN_INITIAL_PASSWORD, {
      type: argon2.argon2id,
    });

    await Employee.create({
      name: env.ADMIN_NAME,
      email,
      passwordHash,
      role: 'ADMIN',
      leadAccess: 'ALL',
      isActive: true,
    });
    console.log(`Created admin account: ${email}`);
  }

  const stageCount = await LeadStage.countDocuments();
  if (stageCount === 0) {
    await LeadStage.insertMany(DEFAULT_STAGES);
    console.log('Initialized default lead stages.');
  } else {
    console.log(`Lead stages already exist (${stageCount}). Skipping stage creation.`);
  }

  await Promise.all([
    Employee.syncIndexes(),
    LeadStage.syncIndexes(),
  ]);

  await mongoose.disconnect();
  console.log('Seed completed.');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
