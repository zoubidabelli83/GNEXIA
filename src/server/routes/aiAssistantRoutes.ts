import { Router, type Response } from 'express';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';
import { asyncHandler, HttpError } from '../middleware/errorHandler.ts';
import { validateBody } from '../middleware/validate.ts';
import { getOrCreateUser } from '../../db/repositories/userRepository.ts';
import {
  createAiConversationSchema,
  sendAiMessageSchema,
  sendAiMessageToDocSchema,
  updateAiConversationSchema,
} from '../../validation/schemas.ts';
import {
  createConversationForUser,
  deleteConversationForUser,
  getConversationById,
  getProjectContextForAi,
  insertConversationMessage,
  listConversationsForUser,
  listMessagesForConversation,
  sendAiMessageToWritingStudio,
  toggleSaveAiMessage,
  updateConversationForUser,
} from '../../db/repositories/platformRepository.ts';
import { generateResearchAssistantReply } from '../services/researchAssistantChatService.ts';
import type { SupportedLocale } from '../../types/index.ts';

export const aiAssistantRouter = Router();

aiAssistantRouter.use(requireAuth);

function parseId(raw: string | string[] | undefined, label = 'ID'): number {
  const val = Array.isArray(raw) ? raw[0] : raw;
  const num = Number.parseInt(val ?? '', 10);
  if (!Number.isFinite(num) || num <= 0) throw new HttpError(400, `Invalid ${label}.`, 'INVALID_ID');
  return num;
}

async function resolveUser(req: AuthRequest) {
  return getOrCreateUser(
    req.user!.uid,
    req.user!.email ?? '',
    typeof req.user!.name === 'string' ? req.user!.name : undefined,
  );
}

// GET /api/ai-assistant/conversations
aiAssistantRouter.get(
  '/conversations',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const items = await listConversationsForUser(user.id);
    res.json({ data: items });
  }),
);

// POST /api/ai-assistant/conversations
aiAssistantRouter.post(
  '/conversations',
  validateBody(createAiConversationSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const body = req.body as {
      title: string;
      projectId?: number | null;
      discipline?: string | null;
      language: SupportedLocale;
    };
    const created = await createConversationForUser(user.id, body);
    res.status(201).json({ data: created });
  }),
);

// PATCH /api/ai-assistant/conversations/:id
aiAssistantRouter.patch(
  '/conversations/:id',
  validateBody(updateAiConversationSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id, 'conversation ID');
    const updated = await updateConversationForUser(id, user.id, req.body);
    if (!updated) throw new HttpError(404, 'Conversation not found.', 'NOT_FOUND');
    res.json({ data: updated });
  }),
);

// DELETE /api/ai-assistant/conversations/:id
aiAssistantRouter.delete(
  '/conversations/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id, 'conversation ID');
    const deleted = await deleteConversationForUser(id, user.id);
    if (!deleted) throw new HttpError(404, 'Conversation not found.', 'NOT_FOUND');
    res.json({ data: { deleted: true, id } });
  }),
);

// GET /api/ai-assistant/conversations/:id/messages
aiAssistantRouter.get(
  '/conversations/:id/messages',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id, 'conversation ID');
    const messages = await listMessagesForConversation(id, user.id);
    if (!messages) throw new HttpError(404, 'Conversation not found.', 'NOT_FOUND');
    res.json({ data: messages });
  }),
);

// POST /api/ai-assistant/conversations/:id/messages
aiAssistantRouter.post(
  '/conversations/:id/messages',
  validateBody(sendAiMessageSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id, 'conversation ID');
    const conv = await getConversationById(id, user.id);
    if (!conv) throw new HttpError(404, 'Conversation not found.', 'NOT_FOUND');

    const body = req.body as {
      content: string;
      discipline?: string | null;
      language?: SupportedLocale;
    };

    const priorMessages = (await listMessagesForConversation(id, user.id)) ?? [];
    const userMessage = await insertConversationMessage({
      conversationId: id,
      userId: user.id,
      role: 'user',
      content: body.content,
    });

    const ctx = await getProjectContextForAi(conv.projectId, user.id);
    const reply = await generateResearchAssistantReply({
      userId: user.id,
      language: body.language ?? conv.language,
      discipline: body.discipline ?? conv.discipline,
      projectTitle: ctx.project?.title ?? null,
      projectTopic: ctx.project?.topic ?? null,
      projectObjectives: ctx.project?.objectives ?? null,
      projectQuestions: ctx.project?.researchQuestions ?? null,
      projectReferences: ctx.references,
      history: priorMessages.map((m) => ({ role: m.role, content: m.content })),
      userPrompt: body.content,
    });

    const assistantMessage = await insertConversationMessage({
      conversationId: id,
      userId: user.id,
      role: 'assistant',
      content: reply.content,
      modelUsed: reply.modelUsed,
    });

    // Auto-title fresh conversations from first user message
    if (priorMessages.length === 0 && conv.title === 'New Research Conversation') {
      await updateConversationForUser(id, user.id, {
        title: body.content.slice(0, 64).trim(),
      });
    }

    res.status(201).json({ data: { userMessage, assistantMessage } });
  }),
);

// PATCH /api/ai-assistant/messages/:id/save
aiAssistantRouter.patch(
  '/messages/:id/save',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id, 'message ID');
    const isSaved = req.body?.isSaved !== false;
    const updated = await toggleSaveAiMessage(id, user.id, Boolean(isSaved));
    if (!updated) throw new HttpError(404, 'Message not found.', 'NOT_FOUND');
    res.json({ data: updated });
  }),
);

// POST /api/ai-assistant/messages/:id/send-to-studio
aiAssistantRouter.post(
  '/messages/:id/send-to-studio',
  validateBody(sendAiMessageToDocSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await resolveUser(req);
    const id = parseId(req.params.id, 'message ID');
    const result = await sendAiMessageToWritingStudio(id, user.id, req.body);
    if (!result) throw new HttpError(404, 'Message not found.', 'NOT_FOUND');
    if (result === 'TARGET_NOT_FOUND') {
      throw new HttpError(404, 'Target Writing Studio document not found.', 'TARGET_NOT_FOUND');
    }
    res.json({ data: result });
  }),
);
