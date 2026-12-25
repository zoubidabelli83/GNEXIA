/**
 * One-time CLI procedure to promote an existing, verified, active GNEXIA user
 * to administrator — or safely roll that promotion back.
 *
 * Security guarantees:
 * - Never imported by the Express API or frontend bundle.
 * - Never runs automatically.
 * - Requires --email, matching --confirm, explicit --action, and --execute to write.
 * - Uses parameterized Drizzle ORM queries inside a single transaction.
 * - Updates only `role` and `updated_at`, preserving all other columns.
 * - Records every role transition in `audit_logs`.
 * - Never prints UIDs, tokens, passwords, or database credentials.
 *
 * Dry run example:
 *   npx tsx scripts/adminRoleBootstrap.ts --action promote --email user@example.com --confirm user@example.com
 *
 * Execute promotion (only after explicit approval):
 *   npx tsx scripts/adminRoleBootstrap.ts --action promote --email user@example.com --confirm user@example.com --execute
 *
 * Safe rollback:
 *   npx tsx scripts/adminRoleBootstrap.ts --action rollback --email user@example.com --confirm user@example.com --previous-role researcher --execute
 */
import 'dotenv/config';
import { eq, sql } from 'drizzle-orm';
import { db } from '../src/db/index.ts';
import { auditLogs, users } from '../src/db/schema.ts';

type BootstrapAction = 'promote' | 'rollback';
type NonAdminRole = 'student' | 'researcher' | 'supervisor';

const ALLOWED_NON_ADMIN_ROLES: ReadonlySet<string> = new Set<NonAdminRole>([
  'student',
  'researcher',
  'supervisor',
]);

function getArgValue(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx === -1 || idx + 1 >= process.argv.length) return undefined;
  return process.argv[idx + 1]?.trim();
}

function hasFlag(flag: string): boolean {
  return process.argv.includes(flag);
}

function fail(message: string): never {
  console.error(`[adminRoleBootstrap] ERROR: ${message}`);
  process.exit(1);
}

async function main(): Promise<void> {
  const rawAction = getArgValue('--action');
  const rawEmail = getArgValue('--email');
  const rawConfirm = getArgValue('--confirm');
  const rawPrevRole = getArgValue('--previous-role') ?? 'researcher';
  const execute = hasFlag('--execute');

  if (rawAction !== 'promote' && rawAction !== 'rollback') {
    fail('Specify --action promote or --action rollback.');
  }
  const action: BootstrapAction = rawAction;

  if (!rawEmail || !rawEmail.includes('@')) {
    fail('Specify a valid target account with --email <address>.');
  }
  if (!rawConfirm || rawConfirm.toLowerCase() !== rawEmail.toLowerCase()) {
    fail('Explicit confirmation required: --confirm must match --email exactly.');
  }
  if (action === 'rollback' && !ALLOWED_NON_ADMIN_ROLES.has(rawPrevRole)) {
    fail('--previous-role must be one of: student, researcher, supervisor.');
  }

  const normalizedEmail = rawEmail.toLowerCase();

  await db.transaction(async (tx) => {
    const matches = await tx
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
        accountStatus: users.accountStatus,
        emailVerified: users.emailVerified,
      })
      .from(users)
      .where(eq(sql`lower(${users.email})`, normalizedEmail));

    if (matches.length === 0) {
      fail(`No user found with email "${rawEmail}". No database changes made.`);
    }
    if (matches.length > 1) {
      fail(
        `Multiple users (${matches.length}) matched email "${rawEmail}". Aborting for safety.`,
      );
    }

    const target = matches[0];
    console.log(
      `[adminRoleBootstrap] Target user: id=${target.id}, email=${target.email}, role=${target.role}, status=${target.accountStatus}, emailVerified=${target.emailVerified}`,
    );

    if (action === 'promote') {
      if (target.accountStatus !== 'active') {
        fail('Target account is not active. Suspended accounts cannot be promoted.');
      }
      if (!target.emailVerified) {
        fail('Target account email is not verified. Verify email before promoting to administrator.');
      }
      if (target.role === 'administrator') {
        console.log('[adminRoleBootstrap] Account already has role=administrator. No changes needed.');
        return;
      }

      if (!execute) {
        console.log(
          `[adminRoleBootstrap] DRY RUN: Would change users.role from "${target.role}" to "administrator" for id=${target.id}. Re-run with --execute after explicit approval.`,
        );
        return;
      }

      const [updated] = await tx
        .update(users)
        .set({
          role: 'administrator',
          updatedAt: new Date(),
        })
        .where(eq(users.id, target.id))
        .returning({
          id: users.id,
          role: users.role,
          updatedAt: users.updatedAt,
        });

      await tx.insert(auditLogs).values({
        actorUserId: target.id,
        action: 'admin.bootstrap_promote',
        targetType: 'user',
        targetId: String(target.id),
        details: {
          email: target.email,
          previousRole: target.role,
          newRole: 'administrator',
          method: 'cli_one_time_bootstrap',
        },
      });

      console.log(
        `[adminRoleBootstrap] PROMOTED: id=${updated.id}, previousRole=${target.role}, newRole=${updated.role}. Audit log recorded.`,
      );
      return;
    }

    // Rollback branch
    if (target.role !== 'administrator') {
      console.log(
        `[adminRoleBootstrap] Account is currently role=${target.role} (not administrator). No rollback needed.`,
      );
      return;
    }

    const rollbackRole = rawPrevRole as NonAdminRole;
    if (!execute) {
      console.log(
        `[adminRoleBootstrap] DRY RUN: Would roll back users.role from "administrator" to "${rollbackRole}" for id=${target.id}. Re-run with --execute to apply.`,
      );
      return;
    }

    const [updated] = await tx
      .update(users)
      .set({
        role: rollbackRole,
        updatedAt: new Date(),
      })
      .where(eq(users.id, target.id))
      .returning({
        id: users.id,
        role: users.role,
        updatedAt: users.updatedAt,
      });

    await tx.insert(auditLogs).values({
      actorUserId: target.id,
      action: 'admin.bootstrap_rollback',
      targetType: 'user',
      targetId: String(target.id),
      details: {
        email: target.email,
        previousRole: target.role,
        newRole: rollbackRole,
        method: 'cli_one_time_bootstrap',
      },
    });

    console.log(
      `[adminRoleBootstrap] ROLLED BACK: id=${updated.id}, previousRole=${target.role}, newRole=${updated.role}. Audit log recorded.`,
    );
  });

  process.exit(0);
}

main().catch((error) => {
  console.error(
    '[adminRoleBootstrap] Fatal error:',
    error instanceof Error ? error.message : 'Unknown error',
  );
  process.exit(1);
});
