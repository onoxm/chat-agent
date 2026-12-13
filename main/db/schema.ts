import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

/** 会话表：标题与时间戳，消息通过 conversation_id 归属 */
export const conversations = sqliteTable(
  'conversations',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    model: text('model').notNull().default(''),
    systemPrompt: text('system_prompt').notNull().default(''),
    verbosity: text('verbosity', { enum: ['detailed', 'concise'] })
      .notNull()
      .default('detailed'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull()
  },
  table => [index('idx_conversations_updated').on(table.updatedAt)]
)

/** 消息表：id 自增，天然成为会话内的顺序键，不依赖 created_at 排序 */
export const messages = sqliteTable(
  'messages',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    conversationId: text('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    role: text('role', { enum: ['user', 'assistant'] }).notNull(),
    content: text('content').notNull(),
    /** 生成该条回答使用的模型，仅 assistant 消息有值 */
    model: text('model').notNull().default(''),
    createdAt: integer('created_at').notNull()
  },
  table => [
    index('idx_messages_conversation').on(table.conversationId, table.id)
  ]
)
