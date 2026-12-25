import { db } from '../index.ts';
import { institutionalInquiries } from '../schema.ts';
import { wrapDatabaseError } from '../errors.ts';
import type { CreateInquiryInput } from '../../validation/schemas.ts';

export async function createInstitutionalInquiry(input: CreateInquiryInput) {
  try {
    const result = await db
      .insert(institutionalInquiries)
      .values({
        fullName: input.fullName,
        email: input.email,
        institution: input.institution,
        role: input.role,
        message: input.message,
      })
      .returning();
    return result[0];
  } catch (error) {
    wrapDatabaseError('createInstitutionalInquiry', error);
  }
}
