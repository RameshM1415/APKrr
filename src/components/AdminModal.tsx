import React, {useEffect, useState} from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Eye,
  EyeOff,
  ImagePlus,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  APP_CATEGORIES,
  type AppCategory,
  type AppItem,
  type NewAppUploadInput,
  type UpdateAppInput,
  type UploadProgressState,
} from '../types';
import {
  getAdminPasswordFromSupabase,
  SUPABASE_SETUP_SQL,
  updateAdminPasswordInSupabase,
} from '../lib/supabaseService';
import {AppImage} from './AppImage';

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  adminPassword: string;
  isSupabaseReady: boolean;
  apps: AppItem[];
  onPublishApp: (
    input: NewAppUploadInput,
    onProgress: (state: UploadProgressState) => void
  ) => Promise<void>;
  onUpdateApp: (
    appId: string,
    input: UpdateAppInput,
    onProgress: (state: UploadProgressState) => void
  ) => Promise<void>;
  onDeleteApp: (appId: string) => Promise<void>;
  onNotify?: (title: string, subtitle?: string, variant?: 'success' | 'error') => void;
}

interface ScreenshotItem {
  id: string;
  previewUrl: string;
  sourceUrl?: string;
  file?: File;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const AdminModal: React.FC<AdminModalProps> = ({
  open,
  onClose,
  adminPassword,
  isSupabaseReady,
  apps,
  onPublishApp,
  onUpdateApp,
  onDeleteApp,
  onNotify,
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [verifyingAuth, setVerifyingAuth] = useState(false);

  const [activeTab, setActiveTab] = useState<'upload' | 'manage' | 'password'>('upload');
  const [showSqlHelper, setShowSqlHelper] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  // Publish form state
  const [name, setName] = useState('');
  const [developer, setDeveloper] = useState('');
  const [version, setVersion] = useState('');
  const [size, setSize] = useState('');
  const [category, setCategory] = useState<AppCategory>('Tools');
  const [rating, setRating] = useState('4.8');
  const [featured, setFeatured] = useState(false);
  const [description, setDescription] = useState('');
  const [apkUrl, setApkUrl] = useState('');

  // App Icon: direct URL or optional file fallback
  const [iconUrlInput, setIconUrlInput] = useState('');
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [iconFilePreview, setIconFilePreview] = useState<string | null>(null);

  // Screenshots: pasted direct URLs and/or optional file fallback
  const [screenshotUrlDraft, setScreenshotUrlDraft] = useState('');
  const [screenshotItems, setScreenshotItems] = useState<ScreenshotItem[]>([]);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgressState | null>(null);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Manage tab state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [manageError, setManageError] = useState('');
  const [manageSuccess, setManageSuccess] = useState('');

  // Edit app modal/form state
  const [editingApp, setEditingApp] = useState<AppItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editDeveloper, setEditDeveloper] = useState('');
  const [editVersion, setEditVersion] = useState('');
  const [editSize, setEditSize] = useState('');
  const [editCategory, setEditCategory] = useState<AppCategory>('Tools');
  const [editRating, setEditRating] = useState('4.8');
  const [editFeatured, setEditFeatured] = useState(false);
  const [editDescription, setEditDescription] = useState('');
  const [editApkUrl, setEditApkUrl] = useState('');
  const [editBannerUrl, setEditBannerUrl] = useState('');
  const [editIconUrlInput, setEditIconUrlInput] = useState('');
  const [editIconFile, setEditIconFile] = useState<File | null>(null);
  const [editIconFilePreview, setEditIconFilePreview] = useState<string | null>(null);
  const [editScreenshotUrlDraft, setEditScreenshotUrlDraft] = useState('');
  const [editScreenshotItems, setEditScreenshotItems] = useState<ScreenshotItem[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editProgress, setEditProgress] = useState<UploadProgressState | null>(null);
  const [editError, setEditError] = useState('');

  // Change Password tab state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  const closeEditForm = () => {
    setEditingApp(null);
    setEditError('');
    setEditProgress(null);
    setEditScreenshotUrlDraft('');
    if (editIconFilePreview) {
      URL.revokeObjectURL(editIconFilePreview);
    }
    setEditIconFile(null);
    setEditIconFilePreview(null);
    editScreenshotItems.forEach((item) => {
      if (item.file) URL.revokeObjectURL(item.previewUrl);
    });
    setEditScreenshotItems([]);
  };

  useEffect(() => {
    if (!open) {
      setIsAuthenticated(false);
      setPasswordInput('');
      setAuthError('');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordError('');
      setPasswordSuccess('');
      setManageSuccess('');
      setManageError('');
      setEditingApp(null);
      setEditError('');
      setEditProgress(null);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !uploading && !updatingPassword && !savingEdit) {
        if (editingApp) {
          closeEditForm();
        } else {
          onClose();
        }
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, uploading, updatingPassword, savingEdit, editingApp, onClose]);

  if (!open) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setVerifyingAuth(true);
    try {
      const expectedPassword = isSupabaseReady
        ? await getAdminPasswordFromSupabase()
        : adminPassword;

      if (passwordInput === expectedPassword) {
        setIsAuthenticated(true);
        setAuthError('');
        setPasswordInput('');
      } else {
        setAuthError('Incorrect admin password.');
      }
    } catch {
      if (passwordInput === adminPassword) {
        setIsAuthenticated(true);
        setAuthError('');
        setPasswordInput('');
      } else {
        setAuthError('Incorrect admin password.');
      }
    } finally {
      setVerifyingAuth(false);
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      const msg = 'Please fill in all three password fields.';
      setPasswordError(msg);
      onNotify?.('Password update failed', msg, 'error');
      return;
    }

    if (newPassword.length < 4) {
      const msg = 'New password must be at least 4 characters.';
      setPasswordError(msg);
      onNotify?.('Password update failed', msg, 'error');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      const msg = 'New password and confirmation do not match.';
      setPasswordError(msg);
      onNotify?.('Password update failed', msg, 'error');
      return;
    }

    setUpdatingPassword(true);
    try {
      await updateAdminPasswordInSupabase(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      const successMsg = 'Admin password updated. Use your new password on next login.';
      setPasswordSuccess(successMsg);
      onNotify?.('Password updated', successMsg, 'success');
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'Failed to update admin password.';
      setPasswordError(errMsg);
      onNotify?.('Password update failed', errMsg, 'error');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleIconUrlChange = (value: string) => {
    setIconUrlInput(value);
    if (value.trim() && iconFile) {
      if (iconFilePreview) URL.revokeObjectURL(iconFilePreview);
      setIconFile(null);
      setIconFilePreview(null);
    }
  };

  const handleIconFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (iconFilePreview) URL.revokeObjectURL(iconFilePreview);
    setIconFile(file);
    setIconFilePreview(URL.createObjectURL(file));
    setIconUrlInput('');
    e.target.value = '';
  };

  const clearIconFile = () => {
    if (iconFilePreview) URL.revokeObjectURL(iconFilePreview);
    setIconFile(null);
    setIconFilePreview(null);
  };

  const handleAddScreenshotUrls = () => {
    const candidates = screenshotUrlDraft
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (candidates.length === 0) return;

    const invalid = candidates.find((url) => !isValidHttpUrl(url));
    if (invalid) {
      setFormError(`Invalid screenshot URL: "${invalid}". Use a full https:// image link.`);
      return;
    }

    setFormError('');
    setScreenshotItems((prev) => {
      const additions: ScreenshotItem[] = candidates.map((url) => ({
        id: `url-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        previewUrl: url,
        sourceUrl: url,
      }));
      return [...prev, ...additions].slice(0, 8);
    });
    setScreenshotUrlDraft('');
  };

  const handleScreenshotFilesPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setScreenshotItems((prev) => {
      const additions: ScreenshotItem[] = files.map((file) => ({
        id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        previewUrl: URL.createObjectURL(file),
        file,
      }));
      return [...prev, ...additions].slice(0, 8);
    });
    e.target.value = '';
  };

  const removeScreenshotItem = (id: string) => {
    setScreenshotItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.file) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const resetForm = () => {
    setName('');
    setDeveloper('');
    setVersion('');
    setSize('');
    setCategory('Tools');
    setRating('4.8');
    setFeatured(false);
    setDescription('');
    setApkUrl('');
    setIconUrlInput('');
    if (iconFilePreview) URL.revokeObjectURL(iconFilePreview);
    setIconFile(null);
    setIconFilePreview(null);
    setScreenshotUrlDraft('');
    screenshotItems.forEach((item) => {
      if (item.file) URL.revokeObjectURL(item.previewUrl);
    });
    setScreenshotItems([]);
  };

  const handlePublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (
      !name.trim() ||
      !developer.trim() ||
      !version.trim() ||
      !size.trim() ||
      !description.trim()
    ) {
      setFormError('Please fill in all required app details.');
      return;
    }

    if (!apkUrl.trim() || !isValidHttpUrl(apkUrl)) {
      setFormError(
        'Please enter a valid Direct APK Download URL starting with https:// (e.g., a GitHub Release link).'
      );
      return;
    }

    const cleanIconUrl = iconUrlInput.trim();
    if (!iconFile && (!cleanIconUrl || !isValidHttpUrl(cleanIconUrl))) {
      setFormError(
        'Please paste a valid App Icon image URL (https://...) or upload an icon file.'
      );
      return;
    }

    // Include any un-added URL currently typed in the screenshot URL input
    const pendingDraftUrls = screenshotUrlDraft
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const url of pendingDraftUrls) {
      if (!isValidHttpUrl(url)) {
        setFormError(`Invalid screenshot URL: "${url}". Use a full https:// link.`);
        return;
      }
    }

    const screenshotUrls = [
      ...screenshotItems.filter((item) => item.sourceUrl).map((item) => item.sourceUrl!),
      ...pendingDraftUrls,
    ];
    const screenshotFiles = screenshotItems
      .filter((item) => item.file)
      .map((item) => item.file!);

    const parsedRating = Math.max(1, Math.min(5, Number(rating) || 4.8));

    setUploading(true);
    setProgress({percent: 12, label: 'Preparing release...'});
    try {
      await onPublishApp(
        {
          name: name.trim(),
          developer: developer.trim(),
          version: version.trim(),
          size: size.trim(),
          category,
          description: description.trim(),
          rating: parsedRating,
          featured,
          apkUrl: apkUrl.trim(),
          iconUrl: cleanIconUrl,
          iconFile,
          screenshotUrls,
          screenshotFiles,
        },
        (state) => setProgress(state)
      );
      setFormSuccess(`"${name.trim()}" published to the store.`);
      resetForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Publishing failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const openEditForm = (app: AppItem) => {
    setConfirmDeleteId(null);
    setManageError('');
    setManageSuccess('');
    setEditError('');
    setEditProgress(null);

    if (editIconFilePreview) URL.revokeObjectURL(editIconFilePreview);
    editScreenshotItems.forEach((item) => {
      if (item.file) URL.revokeObjectURL(item.previewUrl);
    });

    setEditingApp(app);
    setEditName(app.name || '');
    setEditDeveloper(app.developer || '');
    setEditVersion(app.version || '');
    setEditSize(app.size || '');
    setEditCategory(APP_CATEGORIES.includes(app.category) ? app.category : 'Tools');
    setEditRating(String(app.rating ?? 4.8));
    setEditFeatured(Boolean(app.featured));
    setEditDescription(app.description || '');
    setEditApkUrl(app.apk_url || '');
    setEditBannerUrl(app.banner_url || '');
    setEditIconUrlInput(app.icon_url || '');
    setEditIconFile(null);
    setEditIconFilePreview(null);
    setEditScreenshotUrlDraft('');
    setEditScreenshotItems(
      (app.screenshots || []).map((url, idx) => ({
        id: `existing-${idx}-${Date.now()}`,
        previewUrl: url,
        sourceUrl: url,
      }))
    );
  };

  const handleEditIconUrlChange = (value: string) => {
    setEditIconUrlInput(value);
    if (value.trim() && editIconFile) {
      if (editIconFilePreview) URL.revokeObjectURL(editIconFilePreview);
      setEditIconFile(null);
      setEditIconFilePreview(null);
    }
  };

  const handleEditIconFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (editIconFilePreview) URL.revokeObjectURL(editIconFilePreview);
    setEditIconFile(file);
    setEditIconFilePreview(URL.createObjectURL(file));
    setEditIconUrlInput('');
    e.target.value = '';
  };

  const clearEditIconFile = () => {
    if (editIconFilePreview) URL.revokeObjectURL(editIconFilePreview);
    setEditIconFile(null);
    setEditIconFilePreview(null);
  };

  const handleAddEditScreenshotUrls = () => {
    const candidates = editScreenshotUrlDraft
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (candidates.length === 0) return;

    const invalid = candidates.find((url) => !isValidHttpUrl(url));
    if (invalid) {
      setEditError(`Invalid screenshot URL: "${invalid}". Use a full https:// image link.`);
      return;
    }

    setEditError('');
    setEditScreenshotItems((prev) => {
      const additions: ScreenshotItem[] = candidates.map((url) => ({
        id: `edit-url-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        previewUrl: url,
        sourceUrl: url,
      }));
      return [...prev, ...additions].slice(0, 8);
    });
    setEditScreenshotUrlDraft('');
  };

  const handleEditScreenshotFilesPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setEditScreenshotItems((prev) => {
      const additions: ScreenshotItem[] = files.map((file) => ({
        id: `edit-file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        previewUrl: URL.createObjectURL(file),
        file,
      }));
      return [...prev, ...additions].slice(0, 8);
    });
    e.target.value = '';
  };

  const removeEditScreenshotItem = (id: string) => {
    setEditScreenshotItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.file) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleSaveEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApp) return;
    setEditError('');

    if (
      !editName.trim() ||
      !editDeveloper.trim() ||
      !editVersion.trim() ||
      !editSize.trim() ||
      !editDescription.trim()
    ) {
      setEditError('Please fill in all required app details.');
      return;
    }

    if (!editApkUrl.trim() || !isValidHttpUrl(editApkUrl)) {
      setEditError(
        'Please enter a valid Direct APK Download URL starting with https:// (e.g., a GitHub Release link).'
      );
      return;
    }

    const cleanIconUrl = editIconUrlInput.trim();
    if (!editIconFile && (!cleanIconUrl || !isValidHttpUrl(cleanIconUrl))) {
      setEditError(
        'Please paste a valid App Icon image URL (https://...) or upload an icon file.'
      );
      return;
    }

    const cleanBannerUrl = editBannerUrl.trim();
    if (cleanBannerUrl && !isValidHttpUrl(cleanBannerUrl)) {
      setEditError('Invalid Banner URL. Use a full https:// image link or leave it blank.');
      return;
    }

    const pendingDraftUrls = editScreenshotUrlDraft
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const url of pendingDraftUrls) {
      if (!isValidHttpUrl(url)) {
        setEditError(`Invalid screenshot URL: "${url}". Use a full https:// link.`);
        return;
      }
    }

    const screenshotUrls = [
      ...editScreenshotItems.filter((item) => item.sourceUrl).map((item) => item.sourceUrl!),
      ...pendingDraftUrls,
    ];
    const screenshotFiles = editScreenshotItems
      .filter((item) => item.file)
      .map((item) => item.file!);

    const parsedRating = Math.max(1, Math.min(5, Number(editRating) || 4.8));

    setSavingEdit(true);
    setEditProgress({percent: 15, label: 'Preparing changes...'});
    try {
      const targetName = editName.trim();
      await onUpdateApp(
        editingApp.id,
        {
          name: targetName,
          developer: editDeveloper.trim(),
          version: editVersion.trim(),
          size: editSize.trim(),
          category: editCategory,
          description: editDescription.trim(),
          rating: parsedRating,
          featured: editFeatured,
          apkUrl: editApkUrl.trim(),
          bannerUrl: cleanBannerUrl,
          iconUrl: cleanIconUrl,
          iconFile: editIconFile,
          screenshotUrls,
          screenshotFiles,
        },
        (state) => setEditProgress(state)
      );
      closeEditForm();
      setManageSuccess('App updated successfully!');
      onNotify?.('App updated successfully!', `"${targetName}" has been saved to the store.`, 'success');
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Failed to save changes. Please try again.'
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteConfirm = async (appId: string) => {
    setManageError('');
    setManageSuccess('');
    setDeletingId(appId);
    try {
      await onDeleteApp(appId);
      setConfirmDeleteId(null);
    } catch (err) {
      setManageError(err instanceof Error ? err.message : 'Could not delete app.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const activeIconPreview =
    iconFilePreview || (isValidHttpUrl(iconUrlInput) ? iconUrlInput.trim() : null);

  const activeEditIconPreview =
    editIconFilePreview || (isValidHttpUrl(editIconUrlInput) ? editIconUrlInput.trim() : null);

  if (!isAuthenticated) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-login-title"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.1] p-6 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2
                  id="admin-login-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-white"
                >
                  Admin Access
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Enter store administrator password
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin login"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="admin-password-input"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  autoFocus
                  placeholder="Enter admin password"
                  className="w-full h-12 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] pl-4 pr-11 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {authError && (
                <p className="mt-2 text-xs text-rose-600 dark:text-rose-400" role="alert">
                  {authError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={verifyingAuth}
              className="w-full min-h-[46px] rounded-xl bg-[#10B981] hover:bg-emerald-500 dark:hover:bg-emerald-400 text-[#041E15] font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
            >
              {verifyingAuth ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                'Unlock Dashboard'
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm sm:p-4"
      onClick={() => !uploading && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-dashboard-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-3xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.1] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-white/[0.08] shrink-0">
          <div>
            <h2
              id="admin-dashboard-title"
              className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white"
            >
              Admin Dashboard
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isSupabaseReady
                ? 'Connected to Supabase apps table · Direct GitHub Releases APK hosting ready'
                : 'Local Preview Mode — Paste SUPABASE_URL & SUPABASE_ANON_KEY in App.tsx to persist'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsAuthenticated(false)}
              disabled={uploading || savingEdit}
              title="Lock Admin Panel"
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-white/[0.08] text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lock</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={uploading || savingEdit}
              aria-label="Close admin panel"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer disabled:opacity-50"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 sm:px-6 pt-4 shrink-0">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.07]">
            <button
              type="button"
              disabled={savingEdit}
              onClick={() => {
                if (editingApp) closeEditForm();
                setActiveTab('upload');
              }}
              className={`min-h-[42px] px-2 rounded-xl text-xs sm:text-sm font-display font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                activeTab === 'upload'
                  ? 'bg-[#10B981] text-[#041E15]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="truncate">Publish New App</span>
            </button>
            <button
              type="button"
              disabled={savingEdit}
              onClick={() => setActiveTab('manage')}
              className={`min-h-[42px] px-2 rounded-xl text-xs sm:text-sm font-display font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                activeTab === 'manage'
                  ? 'bg-[#10B981] text-[#041E15]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <Database className="w-4 h-4 shrink-0" />
              <span className="truncate">Manage Apps ({apps.length})</span>
            </button>
            <button
              type="button"
              disabled={savingEdit}
              onClick={() => {
                if (editingApp) closeEditForm();
                setActiveTab('password');
              }}
              className={`min-h-[42px] px-2 rounded-xl text-xs sm:text-sm font-display font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                activeTab === 'password'
                  ? 'bg-[#10B981] text-[#041E15]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span className="truncate">Change Password</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {!isSupabaseReady && (
            <div className="rounded-2xl bg-slate-50 dark:bg-[#0B0F19]/90 border border-slate-200 dark:border-white/[0.08] p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Demo mode active. Add <span className="font-mono text-emerald-700 dark:text-emerald-400">SUPABASE_URL</span> and{' '}
                  <span className="font-mono text-emerald-700 dark:text-emerald-400">SUPABASE_ANON_KEY</span> at the top of{' '}
                  <span className="font-mono text-slate-900 dark:text-slate-200">src/App.tsx</span> to save into Supabase.
                </p>
                <button
                  type="button"
                  onClick={() => setShowSqlHelper((prev) => !prev)}
                  className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  SQL Schema
                  {showSqlHelper ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              {showSqlHelper && (
                <div className="mt-3 relative">
                  <pre className="p-3 rounded-xl bg-slate-900 dark:bg-[#070A12] border border-slate-200 dark:border-white/[0.06] text-[11px] font-mono text-slate-200 dark:text-slate-300 overflow-x-auto leading-relaxed">
                    {SUPABASE_SETUP_SQL}
                  </pre>
                  <button
                    type="button"
                    onClick={handleCopySql}
                    className="absolute top-2 right-2 px-2.5 py-1.5 rounded-lg bg-slate-800 dark:bg-[#131B2E] border border-white/[0.1] text-xs text-slate-200 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedSql ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedSql ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'upload' ? (
            <form onSubmit={handlePublishSubmit} className="space-y-4">
              {/* App Name + Developer */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    App Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Nova Player Pro"
                    className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Developer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={developer}
                    onChange={(e) => setDeveloper(e.target.value)}
                    placeholder="e.g. Horizon Mobile Studio"
                    className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Version, Size, Category, Rating */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Version *
                  </label>
                  <input
                    type="text"
                    required
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="1.4.2"
                    className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] px-3.5 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Size *
                  </label>
                  <input
                    type="text"
                    required
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    placeholder="28.4 MB"
                    className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] px-3.5 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AppCategory)}
                    className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                  >
                    {APP_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat} className="bg-white dark:bg-[#0B0F19] text-slate-900 dark:text-white">
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Rating
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    step="0.1"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                    className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Direct APK Download URL (GitHub Releases) */}
              <div>
                <label
                  htmlFor="direct-apk-url"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Direct APK Download URL *
                </label>
                <div className="relative">
                  <Link2
                    className="w-4 h-4 text-emerald-600 dark:text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="direct-apk-url"
                    type="url"
                    required
                    value={apkUrl}
                    onChange={(e) => setApkUrl(e.target.value)}
                    placeholder="https://github.com/username/repo/releases/download/v1.0.0/app.apk"
                    className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] pl-10 pr-3.5 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Paste any direct .apk download URL (e.g., GitHub Releases asset link) for unlimited free hosting.
                </p>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe key features, changelog highlights, and Android compatibility..."
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] p-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500 resize-y"
                />
              </div>

              {/* App Icon URL + Optional File Upload Fallback */}
              <div className="rounded-2xl bg-slate-50 dark:bg-[#0B0F19]/80 border border-slate-200 dark:border-white/[0.08] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="icon-image-url"
                    className="text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    App Icon Image URL *
                  </label>
                  <label className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    Or upload file
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleIconFilePick}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl overflow-hidden bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.1] flex items-center justify-center shrink-0">
                    {activeIconPreview ? (
                      <AppImage
                        src={activeIconPreview}
                        alt="App icon preview"
                        fallbackLabel={name || 'A'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImagePlus className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                    )}
                  </div>

                  {iconFile ? (
                    <div className="flex-1 min-w-0 flex items-center justify-between gap-2 h-11 rounded-xl bg-white dark:bg-[#131B2E] border border-emerald-400 dark:border-emerald-500/30 px-3.5">
                      <span className="text-xs text-emerald-700 dark:text-emerald-300 truncate font-mono">
                        File: {iconFile.name}
                      </span>
                      <button
                        type="button"
                        onClick={clearIconFile}
                        aria-label="Remove uploaded icon file"
                        className="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1 cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <input
                      id="icon-image-url"
                      type="url"
                      value={iconUrlInput}
                      onChange={(e) => handleIconUrlChange(e.target.value)}
                      placeholder="https://raw.githubusercontent.com/.../icon.png"
                      className="flex-1 min-w-0 h-11 rounded-xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.1] px-3.5 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  )}
                </div>
              </div>

              {/* Screenshots Direct URLs + Optional File Upload Fallback */}
              <div className="rounded-2xl bg-slate-50 dark:bg-[#0B0F19]/80 border border-slate-200 dark:border-white/[0.08] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="screenshot-url-input"
                    className="text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Screenshots (Paste Image URLs, up to 8)
                  </label>
                  <label className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5" />
                    Or upload files
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleScreenshotFilesPick}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    id="screenshot-url-input"
                    type="text"
                    value={screenshotUrlDraft}
                    onChange={(e) => setScreenshotUrlDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddScreenshotUrls();
                      }
                    }}
                    placeholder="https://raw.githubusercontent.com/.../screen1.png"
                    className="flex-1 min-w-0 h-11 rounded-xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.1] px-3.5 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddScreenshotUrls}
                    className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#131B2E] hover:bg-emerald-50 dark:hover:bg-[#1B2742] border border-slate-200 dark:border-white/[0.12] text-emerald-700 dark:text-emerald-400 text-xs font-display font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add URL
                  </button>
                </div>

                {screenshotItems.length > 0 ? (
                  <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                    {screenshotItems.map((item, idx) => (
                      <div
                        key={item.id}
                        className="relative h-24 w-16 rounded-xl overflow-hidden border border-slate-200 dark:border-white/[0.1] shrink-0 bg-white dark:bg-[#131B2E]"
                      >
                        <AppImage
                          src={item.previewUrl}
                          alt={`Screenshot preview ${idx + 1}`}
                          fallbackLabel={`${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeScreenshotItem(item.id)}
                          aria-label={`Remove screenshot ${idx + 1}`}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-rose-500 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Paste one or more direct image links and press Enter or Add URL (comma-separated links also supported).
                  </p>
                )}
              </div>

              {/* Featured Toggle */}
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#10B981]"
                />
                <span className="text-sm text-slate-700 dark:text-slate-300">
                  Highlight in Featured Releases banner slider
                </span>
              </label>

              {/* Progress Bar */}
              {uploading && progress && (
                <div className="rounded-2xl bg-slate-50 dark:bg-[#0B0F19] border border-emerald-300 dark:border-emerald-500/30 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-800 dark:text-slate-200 font-medium inline-flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
                      {progress.label}
                    </span>
                    <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                      {progress.percent}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#10B981] transition-all duration-300"
                      style={{width: `${progress.percent}%`}}
                    />
                  </div>
                </div>
              )}

              {formError && (
                <p
                  className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 rounded-xl px-3.5 py-2.5"
                  role="alert"
                >
                  {formError}
                </p>
              )}

              {formSuccess && (
                <p
                  className="text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 rounded-xl px-3.5 py-2.5"
                  role="status"
                >
                  {formSuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={uploading}
                className="w-full min-h-[48px] rounded-xl bg-[#10B981] hover:bg-emerald-500 dark:hover:bg-emerald-400 text-[#041E15] font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-[0.985] disabled:opacity-60 cursor-pointer"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Publishing...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 stroke-[2.4]" />
                    Publish App to Store
                  </>
                )}
              </button>
            </form>
          ) : activeTab === 'manage' ? (
            editingApp ? (
              <form onSubmit={handleSaveEditSubmit} className="space-y-4">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-white/[0.08]">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] shrink-0">
                      <AppImage
                        src={activeEditIconPreview || editingApp.icon_url}
                        alt={editingApp.name}
                        fallbackLabel={editingApp.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                        Edit App
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        Updating {editingApp.name} · v{editingApp.version}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={savingEdit}
                    onClick={closeEditForm}
                    aria-label="Cancel editing"
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer disabled:opacity-50"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* App Name + Developer */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="edit-app-name"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      App Name *
                    </label>
                    <input
                      id="edit-app-name"
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="e.g. Nova Player Pro"
                      className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-app-developer"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Developer Name *
                    </label>
                    <input
                      id="edit-app-developer"
                      type="text"
                      required
                      value={editDeveloper}
                      onChange={(e) => setEditDeveloper(e.target.value)}
                      placeholder="e.g. Horizon Mobile Studio"
                      className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Version, Size, Category, Rating */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  <div>
                    <label
                      htmlFor="edit-app-version"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Version *
                    </label>
                    <input
                      id="edit-app-version"
                      type="text"
                      required
                      value={editVersion}
                      onChange={(e) => setEditVersion(e.target.value)}
                      placeholder="1.1"
                      className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] px-3.5 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-app-size"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      File Size *
                    </label>
                    <input
                      id="edit-app-size"
                      type="text"
                      required
                      value={editSize}
                      onChange={(e) => setEditSize(e.target.value)}
                      placeholder="4.4 MB"
                      className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] px-3.5 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-app-category"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Category *
                    </label>
                    <select
                      id="edit-app-category"
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value as AppCategory)}
                      className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] px-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                    >
                      {APP_CATEGORIES.map((cat) => (
                        <option
                          key={cat}
                          value={cat}
                          className="bg-white dark:bg-[#0B0F19] text-slate-900 dark:text-white"
                        >
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="edit-app-rating"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      Rating
                    </label>
                    <input
                      id="edit-app-rating"
                      type="number"
                      min="1"
                      max="5"
                      step="0.1"
                      value={editRating}
                      onChange={(e) => setEditRating(e.target.value)}
                      className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Direct APK Download URL */}
                <div>
                  <label
                    htmlFor="edit-direct-apk-url"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Direct APK Download URL *
                  </label>
                  <div className="relative">
                    <Link2
                      className="w-4 h-4 text-emerald-600 dark:text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="edit-direct-apk-url"
                      type="url"
                      required
                      value={editApkUrl}
                      onChange={(e) => setEditApkUrl(e.target.value)}
                      placeholder="https://github.com/username/repo/releases/download/v1.0.0/app.apk"
                      className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] pl-10 pr-3.5 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Description / Release Notes */}
                <div>
                  <label
                    htmlFor="edit-app-description"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Description / Release Notes *
                  </label>
                  <textarea
                    id="edit-app-description"
                    rows={3}
                    required
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    placeholder="Describe key features, changelog highlights, and Android compatibility..."
                    className="w-full rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] p-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500 resize-y"
                  />
                </div>

                {/* App Icon URL + Optional File Upload */}
                <div className="rounded-2xl bg-slate-50 dark:bg-[#0B0F19]/80 border border-slate-200 dark:border-white/[0.08] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="edit-icon-image-url"
                      className="text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      App Icon Image URL *
                    </label>
                    <label className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" />
                      Or upload file
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleEditIconFilePick}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl overflow-hidden bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.1] flex items-center justify-center shrink-0">
                      {activeEditIconPreview ? (
                        <AppImage
                          src={activeEditIconPreview}
                          alt="App icon preview"
                          fallbackLabel={editName || 'A'}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImagePlus className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                      )}
                    </div>

                    {editIconFile ? (
                      <div className="flex-1 min-w-0 flex items-center justify-between gap-2 h-11 rounded-xl bg-white dark:bg-[#131B2E] border border-emerald-400 dark:border-emerald-500/30 px-3.5">
                        <span className="text-xs text-emerald-700 dark:text-emerald-300 truncate font-mono">
                          File: {editIconFile.name}
                        </span>
                        <button
                          type="button"
                          onClick={clearEditIconFile}
                          aria-label="Remove uploaded icon file"
                          className="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1 cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <input
                        id="edit-icon-image-url"
                        type="url"
                        value={editIconUrlInput}
                        onChange={(e) => handleEditIconUrlChange(e.target.value)}
                        placeholder="https://raw.githubusercontent.com/.../icon.png"
                        className="flex-1 min-w-0 h-11 rounded-xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.1] px-3.5 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    )}
                  </div>
                </div>

                {/* Banner Image URL */}
                <div>
                  <label
                    htmlFor="edit-banner-url"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Banner Image URL (optional)
                  </label>
                  <input
                    id="edit-banner-url"
                    type="url"
                    value={editBannerUrl}
                    onChange={(e) => setEditBannerUrl(e.target.value)}
                    placeholder="https://raw.githubusercontent.com/.../banner.png"
                    className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] px-3.5 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                  />
                </div>

                {/* Screenshots URLs + Optional File Upload */}
                <div className="rounded-2xl bg-slate-50 dark:bg-[#0B0F19]/80 border border-slate-200 dark:border-white/[0.08] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="edit-screenshot-url-input"
                      className="text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Screenshots (Paste Image URLs, up to 8)
                    </label>
                    <label className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" />
                      Or upload files
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleEditScreenshotFilesPick}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="flex gap-2">
                    <input
                      id="edit-screenshot-url-input"
                      type="text"
                      value={editScreenshotUrlDraft}
                      onChange={(e) => setEditScreenshotUrlDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddEditScreenshotUrls();
                        }
                      }}
                      placeholder="https://raw.githubusercontent.com/.../screen1.png"
                      className="flex-1 min-w-0 h-11 rounded-xl bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.1] px-3.5 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddEditScreenshotUrls}
                      className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#131B2E] hover:bg-emerald-50 dark:hover:bg-[#1B2742] border border-slate-200 dark:border-white/[0.12] text-emerald-700 dark:text-emerald-400 text-xs font-display font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add URL
                    </button>
                  </div>

                  {editScreenshotItems.length > 0 ? (
                    <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                      {editScreenshotItems.map((item, idx) => (
                        <div
                          key={item.id}
                          className="relative h-24 w-16 rounded-xl overflow-hidden border border-slate-200 dark:border-white/[0.1] shrink-0 bg-white dark:bg-[#131B2E]"
                        >
                          <AppImage
                            src={item.previewUrl}
                            alt={`Screenshot preview ${idx + 1}`}
                            fallbackLabel={`${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeEditScreenshotItem(item.id)}
                            aria-label={`Remove screenshot ${idx + 1}`}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-rose-500 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      No screenshots added. Paste direct image links and click Add URL.
                    </p>
                  )}
                </div>

                {/* Featured Toggle */}
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={editFeatured}
                    onChange={(e) => setEditFeatured(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#10B981]"
                  />
                  <span className="text-sm text-slate-700 dark:text-slate-300">
                    Highlight in Featured Releases banner slider
                  </span>
                </label>

                {/* Save Progress */}
                {savingEdit && editProgress && (
                  <div className="rounded-2xl bg-slate-50 dark:bg-[#0B0F19] border border-emerald-300 dark:border-emerald-500/30 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-800 dark:text-slate-200 font-medium inline-flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
                        {editProgress.label}
                      </span>
                      <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                        {editProgress.percent}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-[#10B981] transition-all duration-300"
                        style={{width: `${editProgress.percent}%`}}
                      />
                    </div>
                  </div>
                )}

                {editError && (
                  <p
                    className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 rounded-xl px-3.5 py-2.5"
                    role="alert"
                  >
                    {editError}
                  </p>
                )}

                {/* Bottom Actions: Save Changes + Cancel */}
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={savingEdit}
                    onClick={closeEditForm}
                    className="sm:w-36 min-h-[48px] rounded-xl bg-slate-100 dark:bg-[#0B0F19] hover:bg-slate-200 dark:hover:bg-white/[0.06] border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 font-display font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="flex-1 min-h-[48px] rounded-xl bg-[#10B981] hover:bg-emerald-500 dark:hover:bg-emerald-400 text-[#041E15] font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-[0.985] disabled:opacity-60 cursor-pointer"
                  >
                    {savingEdit ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving Changes...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4 stroke-[2.4]" />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                {manageSuccess && (
                  <p
                    className="text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 rounded-xl px-3.5 py-2.5 flex items-center gap-2"
                    role="status"
                  >
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{manageSuccess}</span>
                  </p>
                )}

                {manageError && (
                  <p className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 rounded-xl px-3.5 py-2.5">
                    {manageError}
                  </p>
                )}

                {apps.length === 0 ? (
                  <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    No apps published yet. Switch to Publish New App to add your first APK.
                  </div>
                ) : (
                  apps.map((app) => (
                    <div
                      key={app.id}
                      className="flex items-center gap-3 sm:gap-3.5 p-3 rounded-2xl bg-slate-50 dark:bg-[#0B0F19]/80 border border-slate-200/80 dark:border-white/[0.07]"
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-white/[0.08] shrink-0">
                        <AppImage
                          src={app.icon_url}
                          alt={app.name}
                          fallbackLabel={app.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {app.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate mt-0.5">
                          {app.category} · v{app.version} · {app.size}
                        </p>
                      </div>

                      {confirmDeleteId === app.id ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={deletingId === app.id}
                            onClick={() => handleDeleteConfirm(app.id)}
                            className="min-h-[38px] px-3 rounded-xl bg-rose-500 hover:bg-rose-600 dark:hover:bg-rose-400 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {deletingId === app.id ? 'Removing...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === app.id}
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[38px] px-2.5 rounded-xl bg-slate-200 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white text-xs cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditForm(app)}
                            aria-label={`Edit ${app.name}`}
                            className="min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(app.id)}
                            aria-label={`Delete ${app.name}`}
                            className="min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )
          ) : (
            <form onSubmit={handleChangePasswordSubmit} className="max-w-md mx-auto space-y-4 py-2">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Update Admin Password
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Stored in Supabase <span className="font-mono text-slate-700 dark:text-slate-300">admin_settings</span> (row id = 1) and required on your next admin login.
                </p>
              </div>

              <div>
                <label
                  htmlFor="current-admin-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Current Password *
                </label>
                <div className="relative">
                  <input
                    id="current-admin-password"
                    type={showCurrentPwd ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                      if (passwordSuccess) setPasswordSuccess('');
                    }}
                    placeholder="Enter current password"
                    className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] pl-3.5 pr-11 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPwd((prev) => !prev)}
                    aria-label={showCurrentPwd ? 'Hide current password' : 'Show current password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-admin-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  New Password *
                </label>
                <div className="relative">
                  <input
                    id="new-admin-password"
                    type={showNewPwd ? 'text' : 'password'}
                    required
                    minLength={4}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                      if (passwordSuccess) setPasswordSuccess('');
                    }}
                    placeholder="Minimum 4 characters"
                    className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] pl-3.5 pr-11 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd((prev) => !prev)}
                    aria-label={showNewPwd ? 'Hide new password' : 'Show new password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="confirm-admin-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Confirm New Password *
                </label>
                <div className="relative">
                  <input
                    id="confirm-admin-password"
                    type={showConfirmPwd ? 'text' : 'password'}
                    required
                    minLength={4}
                    value={confirmNewPassword}
                    onChange={(e) => {
                      setConfirmNewPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                      if (passwordSuccess) setPasswordSuccess('');
                    }}
                    placeholder="Re-enter new password"
                    className="w-full h-11 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-white/[0.1] pl-3.5 pr-11 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-[#0B0F19] focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPwd((prev) => !prev)}
                    aria-label={showConfirmPwd ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {passwordError && (
                <p
                  className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/25 rounded-xl px-3.5 py-2.5"
                  role="alert"
                >
                  {passwordError}
                </p>
              )}

              {passwordSuccess && (
                <p
                  className="text-xs text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 rounded-xl px-3.5 py-2.5"
                  role="status"
                >
                  {passwordSuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={updatingPassword}
                className="w-full min-h-[48px] rounded-xl bg-[#10B981] hover:bg-emerald-500 dark:hover:bg-emerald-400 text-[#041E15] font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-[0.985] disabled:opacity-60 cursor-pointer"
              >
                {updatingPassword ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Updating Password...
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4 stroke-[2.4]" />
                    Update Password
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
