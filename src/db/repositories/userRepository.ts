import { eq } from 'drizzle-orm';
import { db } from '../index.ts';
import { users } from '../schema.ts';
import { wrapDatabaseError } from '../errors.ts';
import type {
  CompleteRegistrationInput,
  UpdateProfileInput,
  UpdateSettingsInput,
} from '../../validation/schemas.ts';
import type { AcademicRole, UserRole } from '../../types/index.ts';

/**
 * Safely derives the default non-admin RBAC role from an academic level.
 * Administrator privileges can never be self-assigned through registration or profile edits.
 */
function mapAcademicLevelToRole(academicRole: AcademicRole): Exclude<UserRole, 'administrator'> {
  switch (academicRole) {
    case 'undergraduate':
    case 'masters':
      return 'student';
    case 'supervisor':
    case 'institution':
      return 'supervisor';
    case 'phd':
    case 'researcher':
    default:
      return 'researcher';
  }
}

export async function getUserByUid(uid: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    wrapDatabaseError('getUserByUid', error);
  }
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string,
  emailVerified = false,
) {
  try {
    const safeName = (displayName ?? email.split('@')[0] ?? 'Researcher').trim().slice(0, 120);
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: safeName,
        emailVerified,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          emailVerified,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    wrapDatabaseError('getOrCreateUser', error);
  }
}

export async function completeUserRegistration(
  uid: string,
  email: string,
  input: CompleteRegistrationInput,
  emailVerified = false,
) {
  try {
    const derivedRole = mapAcademicLevelToRole(input.academicRole);
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: input.displayName,
        academicRole: input.academicRole,
        role: derivedRole,
        researchDiscipline: input.researchDiscipline,
        institutionName: input.institutionName,
        preferredLocale: input.preferredLocale,
        preferredAcademicLanguage: input.preferredLocale,
        emailVerified,
        termsAcceptedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: input.displayName,
          academicRole: input.academicRole,
          researchDiscipline: input.researchDiscipline,
          institutionName: input.institutionName,
          preferredLocale: input.preferredLocale,
          preferredAcademicLanguage: input.preferredLocale,
          emailVerified,
          termsAcceptedAt: new Date(),
          updatedAt: new Date(),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    wrapDatabaseError('completeUserRegistration', error);
  }
}

export async function updateUserProfile(uid: string, input: UpdateProfileInput) {
  try {
    const updates: Partial<typeof users.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.displayName !== undefined) updates.displayName = input.displayName;
    if (input.photoUrl !== undefined) updates.photoUrl = input.photoUrl || null;
    if (input.academicRole !== undefined) updates.academicRole = input.academicRole;
    if (input.institutionName !== undefined) updates.institutionName = input.institutionName || null;
    if (input.department !== undefined) updates.department = input.department || null;
    if (input.researchDiscipline !== undefined)
      updates.researchDiscipline = input.researchDiscipline || null;
    if (input.researchInterests !== undefined)
      updates.researchInterests = input.researchInterests || null;
    if (input.biography !== undefined) updates.biography = input.biography || null;
    if (input.preferredLocale !== undefined) updates.preferredLocale = input.preferredLocale;

    const result = await db
      .update(users)
      .set(updates)
      .where(eq(users.uid, uid))
      .returning();
    return result[0] ?? null;
  } catch (error) {
    wrapDatabaseError('updateUserProfile', error);
  }
}

export async function updateUserSettings(uid: string, input: UpdateSettingsInput) {
  try {
    const updates: Partial<typeof users.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.preferredLocale !== undefined) updates.preferredLocale = input.preferredLocale;
    if (input.preferredAcademicLanguage !== undefined)
      updates.preferredAcademicLanguage = input.preferredAcademicLanguage;
    if (input.timeZone !== undefined) updates.timeZone = input.timeZone;
    if (input.defaultCitationStyle !== undefined)
      updates.defaultCitationStyle = input.defaultCitationStyle;
    if (input.profileVisibility !== undefined)
      updates.profileVisibility = input.profileVisibility;
    if (input.notifyProjectUpdates !== undefined)
      updates.notifyProjectUpdates = input.notifyProjectUpdates;
    if (input.notifyReviewComments !== undefined)
      updates.notifyReviewComments = input.notifyReviewComments;
    if (input.notifyWeeklyDigest !== undefined)
      updates.notifyWeeklyDigest = input.notifyWeeklyDigest;
    if (input.allowAiDataProcessing !== undefined)
      updates.allowAiDataProcessing = input.allowAiDataProcessing;
    if (input.shareAnalytics !== undefined) updates.shareAnalytics = input.shareAnalytics;

    const result = await db
      .update(users)
      .set(updates)
      .where(eq(users.uid, uid))
      .returning();
    return result[0] ?? null;
  } catch (error) {
    wrapDatabaseError('updateUserSettings', error);
  }
}

export async function deleteUserByUid(uid: string) {
  try {
    const deleted = await db
      .delete(users)
      .where(eq(users.uid, uid))
      .returning({ id: users.id });
    return deleted.length > 0;
  } catch (error) {
    wrapDatabaseError('deleteUserByUid', error);
  }
}

export async function countUsersByRole() {
  try {
    const allUsers = await db.select({ role: users.role }).from(users);
    const summary: Record<UserRole, number> = {
      student: 0,
      researcher: 0,
      supervisor: 0,
      administrator: 0,
    };
    for (const row of allUsers) {
      summary[row.role] = (summary[row.role] ?? 0) + 1;
    }
    return { total: allUsers.length, byRole: summary };
  } catch (error) {
    wrapDatabaseError('countUsersByRole', error);
  }
}
