import {createClient, type SupabaseClient} from '@supabase/supabase-js';
import type {AppItem, NewAppUploadInput, UploadProgressState} from '../types';

export interface SupabaseStoreConfig {
  url: string;
  anonKey: string;
  bucket: string;
  table: string;
}

export function isSupabaseConfigured(url: string, anonKey: string): boolean {
  const cleanUrl = url.trim();
  const cleanKey = anonKey.trim();
  return (
    cleanUrl.length > 0 &&
    cleanKey.length > 0 &&
    !cleanUrl.includes('YOUR_SUPABASE') &&
    !cleanKey.includes('YOUR_SUPABASE') &&
    (cleanUrl.startsWith('https://') || cleanUrl.startsWith('http://'))
  );
}

let cachedClientKey = '';
let cachedClient: SupabaseClient | null = null;

function createSupabaseClient(url: string, anonKey: string): SupabaseClient {
  const cleanUrl = url.trim();
  const cleanKey = anonKey.trim();
  const key = `${cleanUrl}::${cleanKey}`;
  if (cachedClient && cachedClientKey === key) {
    return cachedClient;
  }
  cachedClientKey = key;
  cachedClient = createClient(cleanUrl, cleanKey, {
    auth: {persistSession: false},
  });
  return cachedClient;
}

function sanitizeFileName(fileName: string): string {
  return fileName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

function parseScreenshots(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((s) => String(s).trim()).filter(Boolean);
      }
    } catch {
      return raw
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function mapRowToAppItem(
  row: Record<string, unknown>,
  fallbacks?: Partial<AppItem>
): AppItem {
  const screenshots = parseScreenshots(row.screenshots);
  return {
    id: String(row.id ?? fallbacks?.id ?? crypto.randomUUID()),
    name: String(row.name ?? fallbacks?.name ?? 'Untitled App'),
    developer: String(row.developer ?? fallbacks?.developer ?? 'Unknown Developer'),
    category: (row.category as AppItem['category']) || fallbacks?.category || 'Tools',
    version: String(row.version ?? fallbacks?.version ?? '1.0.0'),
    size: String(row.size ?? fallbacks?.size ?? '—'),
    rating:
      typeof row.rating === 'number'
        ? row.rating
        : Number(row.rating) || fallbacks?.rating || 4.8,
    downloads: row.downloads ? String(row.downloads) : fallbacks?.downloads || 'New',
    release_date: String(
      row.release_date ??
        (row.created_at ? String(row.created_at).slice(0, 10) : undefined) ??
        fallbacks?.release_date ??
        new Date().toISOString().slice(0, 10)
    ),
    description: String(row.description ?? fallbacks?.description ?? ''),
    icon_url: String(row.icon_url ?? fallbacks?.icon_url ?? ''),
    banner_url: row.banner_url
      ? String(row.banner_url)
      : fallbacks?.banner_url || screenshots[0] || undefined,
    screenshots: screenshots.length > 0 ? screenshots : fallbacks?.screenshots || [],
    apk_url: String(row.apk_url ?? fallbacks?.apk_url ?? ''),
    featured:
      typeof row.featured === 'boolean'
        ? row.featured
        : Boolean(fallbacks?.featured),
    created_at: row.created_at ? String(row.created_at) : undefined,
  };
}

export async function fetchAppsFromSupabase(config: SupabaseStoreConfig): Promise<AppItem[]> {
  const client = createSupabaseClient(config.url, config.anonKey);
  let {data, error} = await client
    .from(config.table)
    .select('*')
    .order('created_at', {ascending: false});

  if (error && /created_at/i.test(error.message || '')) {
    const retry = await client.from(config.table).select('*');
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    throw new Error(error.message || 'Failed to load apps from Supabase.');
  }

  return (data || []).map((row) => mapRowToAppItem(row as Record<string, unknown>));
}

async function uploadSingleFile(
  client: SupabaseClient,
  bucket: string,
  folder: string,
  file: File
): Promise<string> {
  const uniquePrefix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `${folder}/${uniquePrefix}-${sanitizeFileName(file.name)}`;

  const {error: uploadError} = await client.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || undefined,
  });

  if (uploadError) {
    throw new Error(`Upload failed (${file.name}): ${uploadError.message}`);
  }

  const {data} = client.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export async function publishAppToSupabase(
  config: SupabaseStoreConfig,
  input: NewAppUploadInput,
  onProgress: (state: UploadProgressState) => void
): Promise<AppItem> {
  const client = createSupabaseClient(config.url, config.anonKey);
  const totalUploads = (input.iconFile ? 1 : 0) + input.screenshotFiles.length;
  let completedUploads = 0;

  const advance = (label: string) => {
    const percent =
      totalUploads > 0
        ? Math.min(88, Math.round((completedUploads / totalUploads) * 80) + 10)
        : 45;
    onProgress({percent, label});
  };

  let finalIconUrl = input.iconUrl.trim();
  if (input.iconFile) {
    advance('Uploading app icon...');
    finalIconUrl = await uploadSingleFile(client, config.bucket, 'icons', input.iconFile);
    completedUploads += 1;
  }

  const finalScreenshots: string[] = [...input.screenshotUrls];
  for (let i = 0; i < input.screenshotFiles.length; i++) {
    advance(`Uploading screenshot ${i + 1} of ${input.screenshotFiles.length}...`);
    const url = await uploadSingleFile(
      client,
      config.bucket,
      'screenshots',
      input.screenshotFiles[i]
    );
    finalScreenshots.push(url);
    completedUploads += 1;
  }

  onProgress({percent: 90, label: 'Saving app to Supabase...'});

  const releaseDate = new Date().toISOString().slice(0, 10);
  const cleanApkUrl = input.apkUrl.trim();
  const payload: Record<string, unknown> = {
    name: input.name.trim(),
    developer: input.developer.trim(),
    category: input.category,
    version: input.version.trim(),
    size: input.size.trim(),
    rating: input.rating,
    release_date: releaseDate,
    description: input.description.trim(),
    icon_url: finalIconUrl,
    banner_url: finalScreenshots[0] || finalIconUrl,
    screenshots: finalScreenshots,
    apk_url: cleanApkUrl,
    featured: input.featured,
  };

  let data: Record<string, unknown> | null = null;
  let lastError: {message?: string} | null = null;

  // Automatically strip optional columns if the user's Supabase table omits them
  for (let attempt = 0; attempt < 6; attempt++) {
    const result = await client
      .from(config.table)
      .insert([payload])
      .select()
      .single();

    if (!result.error) {
      data = result.data as Record<string, unknown>;
      lastError = null;
      break;
    }

    lastError = result.error;
    const missingColMatch = /'([a-z0-9_]+)'\s+column/i.exec(result.error.message || '');
    if (missingColMatch && missingColMatch[1] in payload) {
      delete payload[missingColMatch[1]];
      continue;
    }
    break;
  }

  if (lastError || !data) {
    throw new Error(lastError?.message || 'Failed to insert app record into Supabase.');
  }

  onProgress({percent: 100, label: 'Published successfully'});

  return mapRowToAppItem(data, {
    name: input.name.trim(),
    developer: input.developer.trim(),
    category: input.category,
    version: input.version.trim(),
    size: input.size.trim(),
    rating: input.rating,
    release_date: releaseDate,
    description: input.description.trim(),
    icon_url: finalIconUrl,
    banner_url: finalScreenshots[0] || finalIconUrl,
    screenshots: finalScreenshots,
    apk_url: cleanApkUrl,
    featured: input.featured,
  });
}

export async function deleteAppFromSupabase(
  config: SupabaseStoreConfig,
  appId: string
): Promise<void> {
  const client = createSupabaseClient(config.url, config.anonKey);
  const {error} = await client.from(config.table).delete().eq('id', appId);
  if (error) {
    throw new Error(error.message || 'Failed to delete app from Supabase.');
  }
}

export const SUPABASE_SETUP_SQL = `-- Run in your Supabase SQL Editor
create table if not exists public.apps (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  developer text not null,
  category text not null,
  version text not null,
  size text not null,
  rating numeric default 4.8,
  release_date text not null,
  description text not null,
  icon_url text not null,
  banner_url text,
  screenshots text[] default '{}',
  apk_url text not null,
  featured boolean default false,
  created_at timestamptz default now()
);

-- Create a public Storage bucket named: appstore-files`;
