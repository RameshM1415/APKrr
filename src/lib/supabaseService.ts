import {createClient} from '@supabase/supabase-js';
import type {
  AppItem,
  NewAppUploadInput,
  UpdateAppInput,
  UploadProgressState,
} from '../types';

export const supabaseUrl = 'https://cfculqzxcmxmvebkxuvg.supabase.co';
export const supabaseAnonKey =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNmY3VscXp4Y214bXZlYmt4dXZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY2NTgzOTEsImV4cCI6MjExMjIzNDM5MX0.zvlUvcQDURCK9pyByBEtK3aHNyxZ3f7g5YiSU9oqqeQ';
export const ADMIN_PASSWORD = 'admin123';
export const SUPABASE_BUCKET = 'appstore-files';
export const SUPABASE_TABLE = 'apps';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {persistSession: false},
});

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

export async function fetchAppsFromSupabase(): Promise<AppItem[]> {
  let {data, error} = await supabase
    .from(SUPABASE_TABLE)
    .select('*')
    .order('created_at', {ascending: false});

  if (error && /created_at/i.test(error.message || '')) {
    const retry = await supabase.from(SUPABASE_TABLE).select('*');
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    throw new Error(error.message || 'Failed to load apps from Supabase.');
  }

  return (data || []).map((row) => mapRowToAppItem(row as Record<string, unknown>));
}

async function uploadSingleFile(folder: string, file: File): Promise<string> {
  const uniquePrefix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `${folder}/${uniquePrefix}-${sanitizeFileName(file.name)}`;

  const {error: uploadError} = await supabase.storage
    .from(SUPABASE_BUCKET)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || undefined,
    });

  if (uploadError) {
    throw new Error(`Upload failed (${file.name}): ${uploadError.message}`);
  }

  const {data} = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function publishAppToSupabase(
  input: NewAppUploadInput,
  onProgress: (state: UploadProgressState) => void
): Promise<AppItem> {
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
    finalIconUrl = await uploadSingleFile('icons', input.iconFile);
    completedUploads += 1;
  }

  const finalScreenshots: string[] = [...input.screenshotUrls];
  for (let i = 0; i < input.screenshotFiles.length; i++) {
    advance(`Uploading screenshot ${i + 1} of ${input.screenshotFiles.length}...`);
    const url = await uploadSingleFile('screenshots', input.screenshotFiles[i]);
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

  // Automatically strip optional columns if the Supabase table omits them
  for (let attempt = 0; attempt < 6; attempt++) {
    const result = await supabase
      .from(SUPABASE_TABLE)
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

export async function updateAppInSupabase(
  appId: string,
  input: UpdateAppInput,
  onProgress?: (state: UploadProgressState) => void
): Promise<AppItem> {
  const totalUploads = (input.iconFile ? 1 : 0) + input.screenshotFiles.length;
  let completedUploads = 0;

  const advance = (label: string) => {
    const percent =
      totalUploads > 0
        ? Math.min(88, Math.round((completedUploads / totalUploads) * 80) + 10)
        : 45;
    onProgress?.({percent, label});
  };

  let finalIconUrl = input.iconUrl.trim();
  if (input.iconFile) {
    advance('Uploading new app icon...');
    finalIconUrl = await uploadSingleFile('icons', input.iconFile);
    completedUploads += 1;
  }

  const finalScreenshots: string[] = [...input.screenshotUrls];
  for (let i = 0; i < input.screenshotFiles.length; i++) {
    advance(`Uploading screenshot ${i + 1} of ${input.screenshotFiles.length}...`);
    const url = await uploadSingleFile('screenshots', input.screenshotFiles[i]);
    finalScreenshots.push(url);
    completedUploads += 1;
  }

  onProgress?.({percent: 90, label: 'Saving changes to Supabase...'});

  const cleanApkUrl = input.apkUrl.trim();
  const cleanBannerUrl =
    input.bannerUrl?.trim() || finalScreenshots[0] || finalIconUrl;

  const payload: Record<string, unknown> = {
    name: input.name.trim(),
    developer: input.developer.trim(),
    category: input.category,
    version: input.version.trim(),
    size: input.size.trim(),
    rating: input.rating,
    description: input.description.trim(),
    icon_url: finalIconUrl,
    banner_url: cleanBannerUrl,
    screenshots: finalScreenshots,
    apk_url: cleanApkUrl,
    featured: input.featured,
  };

  let data: Record<string, unknown> | null = null;
  let lastError: {message?: string} | null = null;

  // Automatically strip optional columns if the Supabase table omits them
  for (let attempt = 0; attempt < 6; attempt++) {
    const result = await supabase
      .from(SUPABASE_TABLE)
      .update(payload)
      .eq('id', appId)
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
    throw new Error(lastError?.message || 'Failed to update app record in Supabase.');
  }

  onProgress?.({percent: 100, label: 'Changes saved'});

  return mapRowToAppItem(data, {
    id: appId,
    name: input.name.trim(),
    developer: input.developer.trim(),
    category: input.category,
    version: input.version.trim(),
    size: input.size.trim(),
    rating: input.rating,
    description: input.description.trim(),
    icon_url: finalIconUrl,
    banner_url: cleanBannerUrl,
    screenshots: finalScreenshots,
    apk_url: cleanApkUrl,
    featured: input.featured,
  });
}

export async function deleteAppFromSupabase(appId: string): Promise<void> {
  const {error} = await supabase.from(SUPABASE_TABLE).delete().eq('id', appId);
  if (error) {
    throw new Error(error.message || 'Failed to delete app from Supabase.');
  }
}

export const SUPABASE_ADMIN_TABLE = 'admin_settings';

export async function getAdminPasswordFromSupabase(): Promise<string> {
  try {
    const {data, error} = await supabase
      .from(SUPABASE_ADMIN_TABLE)
      .select('password')
      .eq('id', 1)
      .maybeSingle();

    if (error || !data || typeof data.password !== 'string' || !data.password.length) {
      return ADMIN_PASSWORD;
    }

    return data.password;
  } catch {
    return ADMIN_PASSWORD;
  }
}

export async function updateAdminPasswordInSupabase(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const storedPassword = await getAdminPasswordFromSupabase();
  if (currentPassword !== storedPassword) {
    throw new Error('Current password is incorrect.');
  }

  if (newPassword.length < 4) {
    throw new Error('New password must be at least 4 characters long.');
  }

  const {error} = await supabase
    .from(SUPABASE_ADMIN_TABLE)
    .upsert({id: 1, password: newPassword}, {onConflict: 'id'})
    .select('id')
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to update password in Supabase.');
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

create table if not exists public.admin_settings (
  id integer primary key,
  password text not null
);

insert into public.admin_settings (id, password)
values (1, 'admin123')
on conflict (id) do nothing;

-- Create a public Storage bucket named: appstore-files`;
