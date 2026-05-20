import { Router } from 'express';
import { getPrisma } from '../lib/prisma';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const prisma = getPrisma();

    const totalActive = await prisma.intern.count({ where: { status: 'Active' } });
    const totalCompleted = await prisma.intern.count({ where: { status: 'Completed' } });
    const waitlisted = await prisma.intern.count({ where: { status: 'Waitlisted' } });
    const pendingConfirmation = await prisma.intern.count({ where: { status: 'Matched' } });
    const guides = await prisma.guide.findMany({
      where: { is_active: true },
      include: {
        interns: {
          where: { status: { in: ['Active', 'Matched'] } },
          select: { id: true },
        },
      },
    });
    const longWaitlistedInterns = await prisma.intern.findMany({
      where: { status: 'Waitlisted' },
      include: { match_logs: { orderBy: { matched_at: 'desc' }, take: 1 } },
    });

    const guidesAtCapacity = guides.filter(
      (g) => g.interns.length >= g.max_capacity,
    ).length;

    const sevenDaysAgo = new Date(Date.now() - 7 * 86400000);
    const longWaitlisted = longWaitlistedInterns.filter((i) => {
      const log = i.match_logs[0];
      return log && log.matched_at < sevenDaysAgo;
    });

    res.json({
      total_active: totalActive,
      total_completed: totalCompleted,
      guides_at_capacity: guidesAtCapacity,
      waitlisted,
      pending_confirmation: pendingConfirmation,
      long_waitlisted_count: longWaitlisted.length,
      long_waitlisted: longWaitlisted.map((i) => ({
        id: i.id,
        full_name: i.full_name,
        intern_type: i.intern_type,
        branch: i.branch,
        waiting_since: i.match_logs[0]?.matched_at,
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load dashboard' });
  }
});

export default router;
