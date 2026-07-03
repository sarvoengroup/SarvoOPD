import { db } from '@/lib/db'

export type AppSettings = Record<string, string>

const settingsCache: AppSettings = {}

export async function getSetting(key: string): Promise<string> {
  if (settingsCache[key] !== undefined) return settingsCache[key]
  const setting = await db.setting.findUnique({ where: { key } })
  const value = setting?.value ?? ''
  settingsCache[key] = value
  return value
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db.setting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  })
  settingsCache[key] = value
}

export async function getSettings(): Promise<AppSettings> {
  const settings = await db.setting.findMany()
  const result: AppSettings = {}
  for (const s of settings) {
    result[s.key] = s.value
    settingsCache[s.key] = s.value
  }
  return result
}

export async function generateNumber(prefix: string, key: string): Promise<string> {
  const current = await getSetting(key)
  const next = String(Number(current) + 1).padStart(4, '0')
  await setSetting(key, String(Number(current) + 1))
  return `${prefix}${next}`
}