import { randomUUID } from 'node:crypto'
import { asc, desc, eq } from 'drizzle-orm'
import { getDb } from './client'
import {
  type Conversation,
  type Message,
  conversations,
  messages
} from './schema'

export type MessageRole = Message['role']

export interface CreateConversationInput {
  id?: string
  title?: string
}

export interface AppendMessageInput {
  conversationId: string
  role: MessageRole
  content?: string
}

export const createConversation = async ({
  id,
  title = '新对话'
}: CreateConversationInput = {}): Promise<Conversation> => {
  const now = Date.now()
  const conversation: Conversation = {
    id: id ?? randomUUID(),
    title,
    createdAt: now,
    updatedAt: now
  }

  await getDb().insert(conversations).values(conversation)

  return conversation
}

export const getConversation = async (id: string) => {
  const rows = await getDb()
    .select()
    .from(conversations)
    .where(eq(conversations.id, id))
    .limit(1)

  return rows[0]
}

export const listConversations = async (limit = 50, offset = 0) => {
  return await getDb()
    .select()
    .from(conversations)
    .orderBy(desc(conversations.updatedAt))
    .limit(limit)
    .offset(offset)
}

export const renameConversation = async (id: string, title: string) => {
  await getDb()
    .update(conversations)
    .set({ title })
    .where(eq(conversations.id, id))
}

export const deleteConversation = async (id: string) => {
  await getDb().delete(conversations).where(eq(conversations.id, id))
}

export const listMessages = async (conversationId: string) => {
  return await getDb()
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.id))
}

/** 追加消息并同步会话的 updated_at，两步在同一事务内 */
export const appendMessage = async ({
  conversationId,
  role,
  content = ''
}: AppendMessageInput) => {
  const db = getDb()
  const now = Date.now()

  return db.transaction(async tx => {
    const inserted = await tx
      .insert(messages)
      .values({ conversationId, role, content, createdAt: now })
      .returning()

    await tx
      .update(conversations)
      .set({ updatedAt: now })
      .where(eq(conversations.id, conversationId))

    return inserted[0]
  })
}

export const updateMessageContent = async (id: number, content: string) => {
  await getDb().update(messages).set({ content }).where(eq(messages.id, id))
}

export const deleteMessage = async (id: number) => {
  await getDb().delete(messages).where(eq(messages.id, id))
}
