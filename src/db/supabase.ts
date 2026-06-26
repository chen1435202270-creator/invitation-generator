import { createClient } from '@supabase/supabase-js';

// 项目从其他平台导出时，Supabase 凭证未随项目迁移。
// 此处使用占位值创建客户端实例 —— Auth 与存储功能在本地预览时不可用，
// 但应用的其他核心功能（模板生成、批量下载等）不受影响。
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? 'https://placeholder.supabase.co';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? 'placeholder-key';

export const supabase = createClient(supabaseUrl, supabaseKey);
