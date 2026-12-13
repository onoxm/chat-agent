import type {
  AppendMessageParams,
  ConversationRecord,
  CreateConversationParams,
  MessageRecord,
  StorageStats,
  Verbosity
} from '@types'
import { asc, count, desc, eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { getDatabaseSize, getDb, hasDatabase } from './client'
import { conversations, messages } from './schema'

export const createConversation = async ({
  title = '新对话',
  model = '',
  systemPrompt = '',
  verbosity = 'detailed'
}: CreateConversationParams = {}): Promise<ConversationRecord> => {
  const now = Date.now()
  const conversation: ConversationRecord = {
    id: randomUUID(),
    title,
    model,
    systemPrompt,
    verbosity,
    createdAt: now,
    updatedAt: now
  }

  await getDb().insert(conversations).values(conversation)

  return conversation
}

export const getConversation = async (
  id: string
): Promise<ConversationRecord | undefined> => {
  // 还没开始过对话时数据库文件不存在，直接返回空
  if (!hasDatabase()) return undefined

  const rows = await getDb()
    .select()
    .from(conversations)
    .where(eq(conversations.id, id))
    .limit(1)

  return rows[0]
}

export const listConversations = async (
  limit = 50,
  offset = 0
): Promise<ConversationRecord[]> => {
  if (!hasDatabase()) return []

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

/** 记录会话最后使用的模型，不改动 updated_at */
export const setConversationModel = async (id: string, model: string) => {
  await getDb()
    .update(conversations)
    .set({ model })
    .where(eq(conversations.id, id))
}

/** 记录会话的回答详略程度，不改动 updated_at */
export const setConversationVerbosity = async (
  id: string,
  verbosity: Verbosity
) => {
  await getDb()
    .update(conversations)
    .set({ verbosity })
    .where(eq(conversations.id, id))
}

export const deleteConversation = async (id: string) => {
  await getDb().delete(conversations).where(eq(conversations.id, id))
}

export const listMessages = async (
  conversationId: string
): Promise<MessageRecord[]> => {
  if (!hasDatabase()) return []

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
}: AppendMessageParams): Promise<MessageRecord> => {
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

/** 设置页存储概览：会话数、消息数与磁盘占用 */
export const getStorageStats = async (): Promise<StorageStats> => {
  if (!hasDatabase()) {
    return { conversations: 0, messages: 0, sizeBytes: 0 }
  }

  const db = getDb()
  const [conversationCount] = await db
    .select({ value: count() })
    .from(conversations)
  const [messageCount] = await db.select({ value: count() }).from(messages)

  return {
    conversations: conversationCount.value,
    messages: messageCount.value,
    sizeBytes: getDatabaseSize()
  }
}
