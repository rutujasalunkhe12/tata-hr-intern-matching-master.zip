import { Router } from 'express';
import multer from 'multer';
import XLSX from 'xlsx';
import { getPrisma } from '../lib/prisma';
import { parseStringArray, toStoredStringArray } from '../utils/stringArray';
import { rankGuides } from '../utils/matching';
import { loadGuides as loadGuidesFromInterns } from './interns';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

function pickCell(row: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = row[key];
    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }
  return '';
}

function toText(value: unknown) {
  if (value === undefined || value === null) return '';
  if (value instanceof Date) return value.toISOString();
  return String(value).trim();
}

function toNumber(value: unknown, fallback: number) {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toDate(value: unknown, fallback: Date) {
  if (value === undefined || value === null || value === '') return fallback;
  if (value instanceof Date) return value;
  if (typeof value === 'number') {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      return new Date(parsed.y, parsed.m - 1, parsed.d);
    }
    return fallback;
  }

  const text = String(value).trim();
  const parsedDate = new Date(text);
  if (!Number.isNaN(parsedDate.getTime())) return parsedDate;

  return fallback;
}

// POST /api/interns/import
router.post('/', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

    const prisma = getPrisma();
    const guides = await loadGuidesFromInterns();

    const created: string[] = [];
    const errors: Array<{ row: number; error: string }> = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNumber = i + 2; // header row assumed at 1

      const full_name = toText(pickCell(row, ['full_name', 'Full Name', 'Name']));
      const email = toText(pickCell(row, ['email', 'Email']));
      const phone = toText(pickCell(row, ['phone', 'Phone']));
      const intern_type = toText(pickCell(row, ['intern_type', 'Intern Type']));
      const college = toText(pickCell(row, ['college', 'College']));
      const branch = toText(pickCell(row, ['branch', 'Branch']));
      const graduation_year = toNumber(pickCell(row, ['graduation_year', 'Graduation Year']), new Date().getFullYear());
      const cgpa = toNumber(pickCell(row, ['cgpa', 'CGPA']), 0);
      const skills = parseStringArray(pickCell(row, ['skills', 'Skills']));
      const preferred_domain = toText(pickCell(row, ['preferred_domain', 'Preferred Domain']));
      const start_date = toDate(pickCell(row, ['start_date', 'Start Date']), new Date());
      const duration_months = toNumber(pickCell(row, ['duration_months', 'Duration Months']), 3);

      if (!full_name || !email || !intern_type) {
        errors.push({ row: rowNumber, error: 'full_name, email and intern_type are required' });
        continue;
      }

      try {
        const internInput = {
          skills,
          branch,
          preferred_domain,
          cgpa,
          intern_type,
        };

        const ranked = rankGuides(internInput as any, guides as any);
        const topMatch = ranked[0] ?? null;

        const intern = await prisma.intern.create({
          data: {
            full_name,
            email,
            phone: phone ?? '',
            intern_type,
            college: college ?? '',
            branch: branch ?? '',
            graduation_year: Number(graduation_year ?? new Date().getFullYear()),
            cgpa: Number(cgpa ?? 0),
            skills: toStoredStringArray(skills),
            preferred_domain: preferred_domain ?? '',
            start_date,
            duration_months: Number(duration_months ?? 3),
            status: topMatch ? 'Matched' : 'Waitlisted',
            assigned_guide_id: topMatch?.guide_id ?? null,
          },
        });

        if (topMatch) {
          await prisma.matchLog.create({
            data: { intern_id: intern.id, guide_id: topMatch.guide_id, match_score: topMatch.total_score },
          });
        }

        created.push(intern.id);
      } catch (err: unknown) {
        console.error('Row import error', err);
        errors.push({ row: rowNumber, error: (err as Error).message || 'Import failed' });
      }
    }

    res.json({ created: created.length, created_ids: created, errors });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to import file' });
  }
});

export default router;
