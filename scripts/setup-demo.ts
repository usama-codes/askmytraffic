/* eslint-disable no-console */

/**
 * Prepares a public demo database: replaces the default admin password and creates a read-only
 * share link at /share/demo. Run it before the site goes online.
 *
 *   pnpm db:seed --days 63 --clear
 *   DEMO_ADMIN_PASSWORD=... pnpm demo:setup
 */
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { ENTITY_TYPE } from '../src/lib/constants';
import { DEMO_DAYS } from '../src/lib/demo-loop';
import { hashPassword } from '../src/lib/password';

const PAGES = ['overview', 'ask', 'events', 'compare', 'breakdown', 'journeys', 'utm', 'revenue'];

async function main() {
  const password = process.env.DEMO_ADMIN_PASSWORD;

  if (!password || password.length < 16) {
    throw new Error('Set DEMO_ADMIN_PASSWORD to at least 16 characters.');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });

  try {
    const website = await prisma.website.findFirst({
      where: { name: 'Demo SaaS', deletedAt: null },
    });

    if (!website) {
      throw new Error('No sample data yet. Run: pnpm db:seed --days 63');
    }

    // The seeder makes a little more than one loop. Overlapping days would double the traffic.
    const { _max } = await prisma.websiteEvent.aggregate({ _max: { createdAt: true } });
    const createdAt = { lt: new Date(+_max.createdAt - DEMO_DAYS * 24 * 60 * 60 * 1000) };

    await prisma.revenue.deleteMany({ where: { createdAt } });
    await prisma.eventData.deleteMany({ where: { createdAt } });
    await prisma.sessionData.deleteMany({ where: { createdAt } });
    await prisma.websiteEvent.deleteMany({ where: { createdAt } });
    await prisma.session.deleteMany({ where: { createdAt, websiteEvents: { none: {} } } });

    await prisma.user.updateMany({
      where: { username: 'admin' },
      data: { password: hashPassword(password) },
    });

    const parameters = Object.fromEntries(PAGES.map(id => [id, true]));
    const share = {
      name: 'Public demo',
      shareType: ENTITY_TYPE.website,
      entityId: website.id,
      parameters: { ...parameters, allowFilter: true },
    };

    await prisma.share.upsert({
      where: { slug: 'demo' },
      update: share,
      create: { id: randomUUID(), slug: 'demo', ...share },
    });

    console.log('Demo ready at /share/demo');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
