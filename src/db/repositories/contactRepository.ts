import { db } from '../index.ts';
import { contactMessages } from '../schema.ts';
import { wrapDatabaseError } from '../errors.ts';
import type { CreateContactMessageInput } from '../../validation/schemas.ts';

export async function createContactMessage(input: CreateContactMessageInput) {
  try {
    const result = await db
      .insert(contactMessages)
      .values({
        name: input.name,
        email: input.email,
        subject: input.subject,
        message: input.message,
      })
      .returning();
    return result[0];
  } catch (error) {
    wrapDatabaseError('createContactMessage', error);
  }
}
