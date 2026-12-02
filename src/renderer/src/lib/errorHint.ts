/** 错误关键词 → 用户能看懂的话 + 下一步（一句话，塞得进纯文本 toast） */
const HINTS: Array<{ keywords: string[]; hint: string }> = [
  {
    keywords: ['heic', 'heif', 'hevc'],
    hint: 'HEIC 需要系统解码器：Windows 设置 → 应用 → 可选功能 → 安装「HEIF 图像扩展」'
  },
  {
    keywords: ['enospc', '空间不足', 'no space'],
    hint: '磁盘空间不够，清理后再试'
  },
  {
    keywords: ['eacces', 'permission denied', '拒绝访问'],
    hint: '没有权限访问这个位置，换个目录或检查文件占用'
  },
  {
    keywords: ['模型下载', '下载失败', 'download'],
    hint: '模型下载失败，检查网络后重试；也可换镜像源'
  },
  {
    keywords: ['econnreset', 'etimedout', 'enotfound', '网络', 'network'],
    hint: '连不上服务，检查网络或代理后重试'
  }
]

/** 用户主动取消不算错误：保持原文，别翻译成"失败" */
const CANCEL_KEYWORDS = ['取消', 'cancelled', 'abort']

/** 原始错误 → 用户能看懂的话 + 下一步（一句话，塞得进 toast） */
export function friendlyError(raw: string): string {
  const text = String(raw ?? '')
  const lower = text.toLowerCase()
  // 取消优先判定：否则"模型下载已取消"会被翻译成下载失败
  if (CANCEL_KEYWORDS.some((keyword) => lower.includes(keyword))) return text
  const rule = HINTS.find((entry) => entry.keywords.some((keyword) => lower.includes(keyword)))
  return rule ? rule.hint : text
}

/** 从 unknown 错误里取出干净的文本：剥 IPC 前缀 + 剥 Error: 前缀 */
export function errorText(error: unknown): string {
  const message =
    error && typeof error === 'object' && 'message' in error
      ? (error as { message?: unknown }).message
      : error
  return String(message ?? '')
    .replace(/^Error invoking remote method '[^']+':\s*/, '')
    .replace(/^Error:\s*/, '')
}

/** 一步到位：unknown 错误 → 可直接 notify 的人话 */
export function explainError(error: unknown): string {
  return friendlyError(errorText(error))
}
