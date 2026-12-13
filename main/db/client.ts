import { configStore } from '@main/store'
import { drizzle } from 'drizzle-orm/sqlite-proxy'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const DB_FILE = 'chat.db'

type Row = Record<string, unknown>

/** 每次加表结构都在数组末尾追加一项，禁止修改已发布的迁移 */
const migrations: Array<(db: DatabaseSync) => void> = [
  db => {
    db.exec(`
      CREATE TABLE IF NOT EXISTS conversations (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
        role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
        content TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_conversations_updated ON conversations (updated_at);
      CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages (conversation_id, id);
    `)
  },
  // v2：记录每个会话最后使用的模型
  db => {
    db.exec(
      "ALTER TABLE conversations ADD COLUMN model TEXT NOT NULL DEFAULT ''"
    )
  },
  // v3：记录每个会话使用的系统提示词，空串表示跟随默认「通用」模式
  db => {
    db.exec(
      "ALTER TABLE conversations ADD COLUMN system_prompt TEXT NOT NULL DEFAULT ''"
    )
  },
  // v4：记录每个会话的回答详略程度
  db => {
    db.exec(
      "ALTER TABLE conversations ADD COLUMN verbosity TEXT NOT NULL DEFAULT 'detailed'"
    )
  },
  // v5：记录每条回答使用的模型，避免切换模型后历史回答跟着改名
  db => {
    db.exec("ALTER TABLE messages ADD COLUMN model TEXT NOT NULL DEFAULT ''")
  }
]

/** 按 PRAGMA user_version 逐版本执行，每个版本单独一个事务 */
const migrate = (db: DatabaseSync) => {
  const row = db.prepare('PRAGMA user_version').get() as
    | { user_version: number }
    | undefined
  let version = Number(row?.user_version ?? 0)

  while (version < migrations.length) {
    db.exec('BEGIN')
    try {
      migrations[version](db)
      version += 1
      db.exec(`PRAGMA user_version = ${version}`)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
}

/** 目录在应用初始化时已补全，这里直接使用，返回数据库文件完整路径 */
const resolveDbPath = () => {
  const dir = configStore.get('conversationsDataPath')

  return join(dir, DB_FILE)
}

/** 首次对话前不创建数据库，读接口据此直接返回空结果 */
export const hasDatabase = () => existsSync(resolveDbPath())

/** 数据库文件占用，含 WAL 与共享内存文件 */
export const getDatabaseSize = () => {
  const dir = configStore.get('conversationsDataPath')

  return [DB_FILE, `${DB_FILE}-wal`, `${DB_FILE}-shm`].reduce((total, name) => {
    try {
      return total + statSync(join(dir, name)).size
    } catch {
      return total
    }
  }, 0)
}

const openDatabase = (path: string) => {
  const db = new DatabaseSync(path)

  db.exec('PRAGMA journal_mode = WAL')
  db.exec('PRAGMA foreign_keys = ON')
  migrate(db)

  return db
}

/**
 * sqlite-proxy 适配器：把 drizzle 生成的 SQL 交给 node:sqlite 执行
 * 行必须按列顺序返回数组，drizzle 内部用下标映射字段
 */
const createDrizzle = (db: DatabaseSync) => {
  return drizzle(async (sql, params, method) => {
    const statement = db.prepare(sql)

    if (method === 'run') {
      statement.run(...params)
      return { rows: [] }
    }

    if (method === 'get') {
      const row = statement.get(...params) as Row | undefined
      // 查不到时必须返回 undefined，drizzle 依赖该值判断「无结果」
      return { rows: (row ? Object.values(row) : undefined) as unknown[] }
    }

    const rows = statement.all(...params) as Row[]

    return { rows: rows.map(row => Object.values(row)) }
  })
}

let raw: DatabaseSync | null = null
let openedPath = ''
let instance: ReturnType<typeof createDrizzle> | null = null

/** 懒加载连接；数据目录在运行时改变时自动关闭旧连接并切到新文件 */
export const getDb = () => {
  const path = resolveDbPath()

  if (!instance || openedPath !== path) {
    raw?.close()
    // 只在真正要写入时才创建目录和数据库文件
    mkdirSync(dirname(path), { recursive: true })
    raw = openDatabase(path)
    openedPath = path
    instance = createDrizzle(raw)
  }

  return instance
}
