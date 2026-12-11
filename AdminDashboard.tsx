import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  Check,
  Download,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  Globe,
  ImagePlus,
  Inbox,
  KeyRound,
  Lock,
  LogOut,
  MessageSquareQuote,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AdminStatus,
  AnalyticsSummary,
  ContactRequest,
  DesignItem,
  Language,
  Project,
  SiteSettings,
  Testimonial,
} from '../types';
import { UI_COPY } from '../i18n/translations';
import { ResilientImage } from './ResilientImage';
import { apiUrl } from '../lib/api';

interface AdminDashboardProps {
  lang: Language;
  onToggleLang: () => void;
  onExit: () => void;
  onDataUpdated: () => Promise<void>;
  initialSettings: SiteSettings;
}

type AdminTab =
  | 'projects'
  | 'designs'
  | 'testimonials'
  | 'content'
  | 'contacts'
  | 'analytics'
  | 'security';

interface ProjectFormState {
  id?: number;
  title_en: string;
  title_ar: string;
  category_en: string;
  category_ar: string;
  description_en: string;
  description_ar: string;
  cover_image: string;
  gallery_images: string[];
  technologies_text: string;
  live_url: string;
  is_published: boolean;
}

const EMPTY_PROJECT_FORM: ProjectFormState = {
  title_en: '',
  title_ar: '',
  category_en: 'Website Design & Development',
  category_ar: 'تصميم وتطوير المواقع',
  description_en: '',
  description_ar: '',
  cover_image: '',
  gallery_images: [],
  technologies_text: '',
  live_url: '',
  is_published: true,
};

interface DesignFormState {
  id?: number;
  title_en: string;
  title_ar: string;
  category_en: string;
  category_ar: string;
  description_en: string;
  description_ar: string;
  image_url: string;
  tools_text: string;
  is_published: boolean;
}

const EMPTY_DESIGN_FORM: DesignFormState = {
  title_en: '',
  title_ar: '',
  category_en: 'UI/UX Design',
  category_ar: 'تصميم واجهات المستخدم',
  description_en: '',
  description_ar: '',
  image_url: '',
  tools_text: 'Figma, UI/UX',
  is_published: true,
};

interface TestimonialFormState {
  id?: number;
  client_name_en: string;
  client_name_ar: string;
  role_en: string;
  role_ar: string;
  company_en: string;
  company_ar: string;
  project_name: string;
  quote_en: string;
  quote_ar: string;
  is_published: boolean;
}

const EMPTY_TESTIMONIAL_FORM: TestimonialFormState = {
  client_name_en: '',
  client_name_ar: '',
  role_en: '',
  role_ar: '',
  company_en: '',
  company_ar: '',
  project_name: '',
  quote_en: '',
  quote_ar: '',
  is_published: true,
};

export function AdminDashboard({
  lang,
  onToggleLang,
  onExit,
  onDataUpdated,
  initialSettings,
}: AdminDashboardProps) {
  const isAr = lang === 'ar';
  const copy = UI_COPY[lang].admin;

  // Auth token kept strictly in React memory (never persisted in localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string>('');
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('projects');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Projects state
  const [projects, setProjects] = useState<Project[]>([]);
  const [maxProjects, setMaxProjects] = useState(10);
  const [editingProject, setEditingProject] = useState<ProjectFormState | null>(null);
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<number | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [savingProject, setSavingProject] = useState(false);

  // Designs state
  const [designs, setDesigns] = useState<DesignItem[]>([]);
  const [maxDesigns, setMaxDesigns] = useState(30);
  const [editingDesign, setEditingDesign] = useState<DesignFormState | null>(null);
  const [confirmDeleteDesignId, setConfirmDeleteDesignId] = useState<number | null>(null);
  const [uploadingDesignImg, setUploadingDesignImg] = useState(false);
  const [savingDesign, setSavingDesign] = useState(false);

  // Testimonials state
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [editingTestimonial, setEditingTestimonial] = useState<TestimonialFormState | null>(null);
  const [confirmDeleteTestimonialId, setConfirmDeleteTestimonialId] = useState<number | null>(null);
  const [savingTestimonial, setSavingTestimonial] = useState(false);

  // Content settings state
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingHeroImg, setUploadingHeroImg] = useState(false);
  const [uploadingAboutImg, setUploadingAboutImg] = useState(false);

  // Contacts state
  const [contacts, setContacts] = useState<ContactRequest[]>([]);
  const [contactFilter, setContactFilter] = useState<'all' | 'new' | 'reviewed' | 'archived'>('all');
  const [confirmDeleteContactId, setConfirmDeleteContactId] = useState<number | null>(null);

  // Analytics state
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [confirmResetAnalytics, setConfirmResetAnalytics] = useState(false);

  // Security password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);

  const showToast = (msg: string) => {
    setErrorMsg('');
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(''), 4000);
  };

  const showErr = (msg: string) => {
    setFeedbackMsg('');
    setErrorMsg(msg);
  };

  const authHeaders = useCallback(
    (extra?: Record<string, string>) => ({
      Authorization: `Bearer ${authToken}`,
      ...(extra || {}),
    }),
    [authToken],
  );

  const fetchAdminStatus = useCallback(async (token?: string) => {
    setLoadingStatus(true);
    try {
      const res = await fetch(apiUrl('/api/admin/status'), {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const data: AdminStatus = await res.json();
      setStatus(data);
    } catch {
      setAuthError(isAr ? 'تعذر التحقق من حالة الخادم.' : 'Unable to reach server.');
    } finally {
      setLoadingStatus(false);
    }
  }, [isAr]);

  useEffect(() => {
    fetchAdminStatus(authToken);
  }, [fetchAdminStatus, authToken]);

  const loadDashboardData = useCallback(async () => {
    if (!authToken) return;
    try {
      const [projRes, designsRes, testimonialsRes, contactsRes, analyticsRes] = await Promise.all([
        fetch(apiUrl('/api/admin/projects'), { headers: authHeaders() }),
        fetch(apiUrl('/api/admin/designs'), { headers: authHeaders() }),
        fetch(apiUrl('/api/admin/testimonials'), { headers: authHeaders() }),
        fetch(apiUrl('/api/admin/contacts'), { headers: authHeaders() }),
        fetch(apiUrl('/api/admin/analytics'), { headers: authHeaders() }),
      ]);

      if (projRes.status === 401) {
        setAuthToken('');
        return;
      }

      if (projRes.ok) {
        const pData = await projRes.json();
        setProjects(pData.projects || []);
        setMaxProjects(pData.maxProjects || 10);
      }
      if (designsRes.ok) {
        const dData = await designsRes.json();
        setDesigns(dData.designs || []);
        setMaxDesigns(dData.maxDesigns || 30);
      }
      if (testimonialsRes.ok) {
        const tData = await testimonialsRes.json();
        setTestimonials(tData.testimonials || []);
      }
      if (contactsRes.ok) {
        const cData = await contactsRes.json();
        setContacts(cData.contacts || []);
      }
      if (analyticsRes.ok) {
        const aData = await analyticsRes.json();
        setAnalytics(aData);
      }
    } catch {
      showErr(isAr ? 'فشل تحميل بيانات لوحة التحكم.' : 'Failed to load dashboard data.');
    }
  }, [authToken, authHeaders, isAr]);

  useEffect(() => {
    if (status?.authenticated && authToken) {
      loadDashboardData();
      setSettingsForm(initialSettings);
    }
  }, [status?.authenticated, authToken, loadDashboardData, initialSettings]);

  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passwordInput.length < 6) {
      setAuthError(
        isAr
          ? 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.'
          : 'Password must be at least 6 characters.',
      );
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError(isAr ? 'كلمتا المرور غير متطابقتين.' : 'Passwords do not match.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch(apiUrl('/api/admin/bootstrap'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Setup failed.');
        return;
      }
      setPasswordInput('');
      setConfirmPasswordInput('');
      setAuthToken(data.token);
    } catch {
      setAuthError(isAr ? 'خطأ في الاتصال بالخادم.' : 'Network error.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!passwordInput) {
      setAuthError(isAr ? 'يرجى إدخال كلمة المرور.' : 'Please enter your password.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch(apiUrl('/api/admin/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || (isAr ? 'كلمة المرور غير صحيحة.' : 'Invalid password.'));
        return;
      }
      setPasswordInput('');
      setAuthToken(data.token);
    } catch {
      setAuthError(isAr ? 'خطأ في الاتصال بالخادم.' : 'Network error.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(apiUrl('/api/admin/logout'), {
        method: 'POST',
        headers: authHeaders(),
      });
    } finally {
      setAuthToken('');
      setEditingProject(null);
    }
  };

  const uploadImageFile = async (file: File): Promise<string | null> => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await fetch(apiUrl('/api/admin/upload'), {
      method: 'POST',
      headers: authHeaders(),
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) {
      showErr(data.error || 'Image upload failed.');
      return null;
    }
    return data.url as string;
  };

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProject) return;
    setUploadingCover(true);
    try {
      const url = await uploadImageFile(file);
      if (url) {
        setEditingProject({ ...editingProject, cover_image: url });
      }
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleGalleryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !files.length || !editingProject) return;
    setUploadingGallery(true);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        const url = await uploadImageFile(file);
        if (url) uploaded.push(url);
      }
      if (uploaded.length > 0) {
        setEditingProject({
          ...editingProject,
          gallery_images: [...editingProject.gallery_images, ...uploaded],
        });
      }
    } finally {
      setUploadingGallery(false);
      e.target.value = '';
    }
  };

  const openEditProject = (p: Project) => {
    setEditingProject({
      id: p.id,
      title_en: p.title_en,
      title_ar: p.title_ar,
      category_en: p.category_en,
      category_ar: p.category_ar,
      description_en: p.description_en,
      description_ar: p.description_ar,
      cover_image: p.cover_image,
      gallery_images: p.gallery_images,
      technologies_text: p.technologies.join(', '),
      live_url: p.live_url,
      is_published: p.is_published,
    });
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;
    setSavingProject(true);
    setErrorMsg('');

    const payload = {
      title_en: editingProject.title_en.trim(),
      title_ar: editingProject.title_ar.trim() || editingProject.title_en.trim(),
      category_en: editingProject.category_en.trim(),
      category_ar: editingProject.category_ar.trim() || editingProject.category_en.trim(),
      description_en: editingProject.description_en.trim(),
      description_ar:
        editingProject.description_ar.trim() || editingProject.description_en.trim(),
      cover_image: editingProject.cover_image.trim(),
      gallery_images: editingProject.gallery_images,
      technologies: editingProject.technologies_text
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      live_url: editingProject.live_url.trim(),
      is_published: editingProject.is_published,
    };

    try {
      const isEdit = Boolean(editingProject.id);
      const url = isEdit
        ? apiUrl(`/api/admin/projects/${editingProject.id}`)
        : apiUrl('/api/admin/projects');
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showErr(data.error || 'Could not save project.');
        return;
      }

      setEditingProject(null);
      await loadDashboardData();
      await onDataUpdated();
      showToast(isAr ? 'تم حفظ المشروع بنجاح.' : 'Project saved successfully.');
    } catch {
      showErr(isAr ? 'تعذر حفظ المشروع.' : 'Failed to save project.');
    } finally {
      setSavingProject(false);
    }
  };

  const handleTogglePublish = async (p: Project) => {
    const res = await fetch(apiUrl(`/api/admin/projects/${p.id}`), {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        ...p,
        is_published: !p.is_published,
      }),
    });
    if (res.ok) {
      await loadDashboardData();
      await onDataUpdated();
    }
  };

  const handleReorder = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= projects.length) return;
    const reordered = [...projects];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    setProjects(reordered);

    const res = await fetch(apiUrl('/api/admin/projects/reorder'), {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ orderedIds: reordered.map((item) => item.id) }),
    });
    if (res.ok) {
      await onDataUpdated();
    }
  };

  const handleDeleteProject = async (id: number) => {
    const res = await fetch(apiUrl(`/api/admin/projects/${id}`), {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      setConfirmDeleteProjectId(null);
      await loadDashboardData();
      await onDataUpdated();
      showToast(isAr ? 'تم حذف المشروع.' : 'Project deleted.');
    }
  };

  const handleDesignImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingDesign) return;
    setUploadingDesignImg(true);
    try {
      const url = await uploadImageFile(file);
      if (url) {
        setEditingDesign({ ...editingDesign, image_url: url });
      }
    } finally {
      setUploadingDesignImg(false);
      e.target.value = '';
    }
  };

  const openEditDesign = (d: DesignItem) => {
    setEditingDesign({
      id: d.id,
      title_en: d.title_en,
      title_ar: d.title_ar,
      category_en: d.category_en,
      category_ar: d.category_ar,
      description_en: d.description_en,
      description_ar: d.description_ar,
      image_url: d.image_url,
      tools_text: d.tools.join(', '),
      is_published: d.is_published,
    });
  };

  const handleSaveDesign = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingDesign) return;
    setSavingDesign(true);
    setErrorMsg('');

    const payload = {
      title_en: editingDesign.title_en.trim(),
      title_ar: editingDesign.title_ar.trim() || editingDesign.title_en.trim(),
      category_en: editingDesign.category_en.trim(),
      category_ar: editingDesign.category_ar.trim() || editingDesign.category_en.trim(),
      description_en: editingDesign.description_en.trim(),
      description_ar:
        editingDesign.description_ar.trim() || editingDesign.description_en.trim(),
      image_url: editingDesign.image_url.trim(),
      tools: editingDesign.tools_text
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      is_published: editingDesign.is_published,
    };

    try {
      const isEdit = Boolean(editingDesign.id);
      const url = isEdit
        ? apiUrl(`/api/admin/designs/${editingDesign.id}`)
        : apiUrl('/api/admin/designs');
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showErr(data.error || 'Could not save design.');
        return;
      }

      setEditingDesign(null);
      await loadDashboardData();
      await onDataUpdated();
      showToast(isAr ? 'تم حفظ التصميم بنجاح.' : 'Design saved successfully.');
    } catch {
      showErr(isAr ? 'تعذر حفظ التصميم.' : 'Failed to save design.');
    } finally {
      setSavingDesign(false);
    }
  };

  const handleToggleDesignPublish = async (d: DesignItem) => {
    const res = await fetch(apiUrl(`/api/admin/designs/${d.id}`), {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        ...d,
        is_published: !d.is_published,
      }),
    });
    if (res.ok) {
      await loadDashboardData();
      await onDataUpdated();
    }
  };

  const handleReorderDesign = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= designs.length) return;
    const reordered = [...designs];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    setDesigns(reordered);

    const res = await fetch(apiUrl('/api/admin/designs/reorder'), {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ orderedIds: reordered.map((item) => item.id) }),
    });
    if (res.ok) {
      await onDataUpdated();
    }
  };

  const handleDeleteDesign = async (id: number) => {
    const res = await fetch(apiUrl(`/api/admin/designs/${id}`), {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      setConfirmDeleteDesignId(null);
      await loadDashboardData();
      await onDataUpdated();
      showToast(isAr ? 'تم حذف التصميم.' : 'Design deleted.');
    }
  };

  const openEditTestimonial = (t: Testimonial) => {
    setEditingTestimonial({
      id: t.id,
      client_name_en: t.client_name_en,
      client_name_ar: t.client_name_ar,
      role_en: t.role_en,
      role_ar: t.role_ar,
      company_en: t.company_en,
      company_ar: t.company_ar,
      project_name: t.project_name,
      quote_en: t.quote_en,
      quote_ar: t.quote_ar,
      is_published: t.is_published,
    });
  };

  const handleSaveTestimonial = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingTestimonial) return;
    setSavingTestimonial(true);
    setErrorMsg('');

    const payload = {
      client_name_en: editingTestimonial.client_name_en.trim(),
      client_name_ar:
        editingTestimonial.client_name_ar.trim() || editingTestimonial.client_name_en.trim(),
      role_en: editingTestimonial.role_en.trim(),
      role_ar: editingTestimonial.role_ar.trim() || editingTestimonial.role_en.trim(),
      company_en: editingTestimonial.company_en.trim(),
      company_ar: editingTestimonial.company_ar.trim() || editingTestimonial.company_en.trim(),
      project_name: editingTestimonial.project_name.trim(),
      quote_en: editingTestimonial.quote_en.trim(),
      quote_ar: editingTestimonial.quote_ar.trim() || editingTestimonial.quote_en.trim(),
      is_published: editingTestimonial.is_published,
    };

    try {
      const isEdit = Boolean(editingTestimonial.id);
      const url = isEdit
        ? apiUrl(`/api/admin/testimonials/${editingTestimonial.id}`)
        : apiUrl('/api/admin/testimonials');
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showErr(data.error || 'Could not save testimonial.');
        return;
      }

      setEditingTestimonial(null);
      await loadDashboardData();
      await onDataUpdated();
      showToast(isAr ? 'تم حفظ رأي العميل بنجاح.' : 'Testimonial saved successfully.');
    } catch {
      showErr(isAr ? 'تعذر حفظ رأي العميل.' : 'Failed to save testimonial.');
    } finally {
      setSavingTestimonial(false);
    }
  };

  const handleToggleTestimonialPublish = async (t: Testimonial) => {
    const res = await fetch(apiUrl(`/api/admin/testimonials/${t.id}`), {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        ...t,
        is_published: !t.is_published,
      }),
    });
    if (res.ok) {
      await loadDashboardData();
      await onDataUpdated();
    }
  };

  const handleDeleteTestimonial = async (id: number) => {
    const res = await fetch(apiUrl(`/api/admin/testimonials/${id}`), {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      setConfirmDeleteTestimonialId(null);
      await loadDashboardData();
      await onDataUpdated();
      showToast(isAr ? 'تم حذف رأي العميل.' : 'Testimonial deleted.');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setErrorMsg('');
    try {
      const res = await fetch(apiUrl('/api/admin/settings'), {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ settings: settingsForm }),
      });
      const data = await res.json();
      if (!res.ok) {
        showErr(data.error || 'Failed to save settings.');
        return;
      }
      setSettingsForm(data.settings);
      await onDataUpdated();
      showToast(isAr ? 'تم تحديث محتوى الموقع بنجاح.' : 'Website content updated.');
    } catch {
      showErr(isAr ? 'حدث خطأ أثناء الحفظ.' : 'Error saving settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleContactStatus = async (
    id: number,
    newStatus: 'new' | 'reviewed' | 'archived',
  ) => {
    const res = await fetch(apiUrl(`/api/admin/contacts/${id}`), {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) {
      setContacts((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c)),
      );
    }
  };

  const handleDeleteContact = async (id: number) => {
    const res = await fetch(apiUrl(`/api/admin/contacts/${id}`), {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      setConfirmDeleteContactId(null);
      setContacts((prev) => prev.filter((c) => c.id !== id));
    }
  };

  const handleResetAnalytics = async () => {
    const res = await fetch(apiUrl('/api/admin/analytics'), {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) {
      setConfirmResetAnalytics(false);
      await loadDashboardData();
      showToast(isAr ? 'تم تصفير الإحصائيات.' : 'Analytics reset.');
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (newPassword.length < 6) {
      showErr(
        isAr
          ? 'كلمة المرور الجديدة يجب أن لا تقل عن 6 أحرف.'
          : 'New password must be at least 6 characters.',
      );
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showErr(isAr ? 'كلمتا المرور غير متطابقتين.' : 'New passwords do not match.');
      return;
    }
    setChangingPassword(true);
    try {
      const res = await fetch(apiUrl('/api/admin/change-password'), {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        showErr(data.error || 'Could not update password.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast(
        isAr ? 'تم تحديث كلمة المرور بنجاح.' : 'Owner password updated successfully.',
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const handleDownloadProjectZip = async () => {
    setDownloadingZip(true);
    setErrorMsg('');
    try {
      const res = await fetch(apiUrl('/api/admin/export-project'), {
        headers: authHeaders(),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showErr(data.error || (isAr ? 'فشل تحميل ملفات المشروع.' : 'Failed to export project archive.'));
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'nexaura-portfolio-final.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(
        isAr ? 'تم تجهيز وتحميل ملفات المشروع (ZIP).' : 'Project archive downloaded successfully.',
      );
    } catch {
      showErr(isAr ? 'تعذر الاتصال بالخادم لتحميل الملف.' : 'Failed to download project archive.');
    } finally {
      setDownloadingZip(false);
    }
  };

  // ---------------- AUTH GATE VIEW ----------------
  if (loadingStatus) {
    return (
      <div className="min-h-screen bg-[#F3F5F8] flex items-center justify-center p-6">
        <div className="text-sm text-[#101828]/70">
          {isAr ? 'جاري التحقق...' : 'Loading owner portal...'}
        </div>
      </div>
    );
  }

  if (!status?.authenticated || !authToken) {
    const needsSetup = status && !status.configured;

    return (
      <div className="min-h-screen bg-[#F3F5F8] flex flex-col">
        <header className="bg-white border-b border-[#101828]/10 px-5 sm:px-8 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#101828] hover:text-[#3563E9] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span>{copy.backToSite}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#101828]/75 hover:text-[#3563E9] cursor-pointer"
          >
            <Globe className="w-4 h-4" />
            <span>{UI_COPY[lang].nav.switchLang}</span>
          </button>
        </header>

        <div className="flex-1 flex items-center justify-center p-5">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#101828]/10 p-7 sm:p-9">
            <div className="w-11 h-11 rounded-xl bg-[#3563E9]/10 text-[#3563E9] flex items-center justify-center mb-5">
              <Lock className="w-5 h-5" />
            </div>

            <h1 className="text-xl font-semibold text-[#101828] mb-2">
              {needsSetup ? copy.setupTitle : copy.loginTitle}
            </h1>
            <p className="text-sm text-[#101828]/70 leading-relaxed mb-6">
              {needsSetup ? copy.setupSubtitle : copy.loginSubtitle}
            </p>

            <form
              onSubmit={needsSetup ? handleBootstrap : handleLogin}
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="admin-pass"
                  className="block text-xs font-medium text-[#101828]/80 mb-1.5"
                >
                  {copy.passwordLabel}
                </label>
                <input
                  id="admin-pass"
                  type="password"
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                />
              </div>

              {needsSetup && (
                <div>
                  <label
                    htmlFor="admin-pass-confirm"
                    className="block text-xs font-medium text-[#101828]/80 mb-1.5"
                  >
                    {copy.confirmPasswordLabel}
                  </label>
                  <input
                    id="admin-pass-confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                  />
                </div>
              )}

              {authError && (
                <div role="alert" className="text-xs font-medium text-red-600">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full min-h-[46px] bg-[#3563E9] hover:bg-[#2851CC] disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                {needsSetup ? copy.setupBtn : copy.loginBtn}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- AUTHENTICATED DASHBOARD VIEW ----------------
  const filteredContacts = contacts.filter((c) =>
    contactFilter === 'all' ? true : c.status === contactFilter,
  );

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof FolderKanban }> = [
    { id: 'projects', label: copy.tabs.projects, icon: FolderKanban },
    { id: 'designs', label: copy.tabs.designs, icon: Palette },
    { id: 'testimonials', label: copy.tabs.testimonials, icon: MessageSquareQuote },
    { id: 'content', label: copy.tabs.content, icon: FileText },
    { id: 'contacts', label: copy.tabs.contacts, icon: Inbox },
    { id: 'analytics', label: copy.tabs.analytics, icon: BarChart3 },
    { id: 'security', label: copy.tabs.security, icon: KeyRound },
  ];

  return (
    <div className="min-h-screen bg-[#F3F5F8] text-[#101828] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#101828]/10 px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="min-h-[40px] inline-flex items-center gap-2 text-sm font-medium text-[#101828]/80 hover:text-[#3563E9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span className="hidden sm:inline">{copy.backToSite}</span>
          </button>
          <span className="h-5 w-[1px] bg-[#101828]/15 hidden sm:block" />
          <h1 className="text-sm sm:text-base font-semibold text-[#101828] truncate">
            {copy.title}
          </h1>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={downloadingZip}
            onClick={handleDownloadProjectZip}
            className="min-h-[40px] px-3.5 py-2 text-xs font-medium bg-[#101828] hover:bg-[#1E293B] disabled:opacity-60 text-white rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {downloadingZip
                ? isAr
                  ? 'جاري التجهيز...'
                  : 'Exporting...'
                : isAr
                  ? 'تحميل المشروع ZIP'
                  : 'Download ZIP'}
            </span>
          </button>
          <button
            type="button"
            onClick={onToggleLang}
            className="min-h-[40px] px-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#101828]/75 hover:text-[#3563E9] cursor-pointer"
          >
            <Globe className="w-4 h-4" />
            <span>{UI_COPY[lang].nav.switchLang}</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-[#101828] border border-[#101828]/15 hover:border-red-500/40 hover:text-red-600 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{copy.logout}</span>
          </button>
        </div>
      </header>

      <div className="max-w-[1320px] w-full mx-auto px-5 sm:px-8 py-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#101828]/10 p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#3563E9] text-white'
                    : 'text-[#101828]/75 hover:bg-[#F3F5F8] hover:text-[#101828]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <main className="lg:col-span-9 space-y-6 min-w-0">
          {(feedbackMsg || errorMsg) && (
            <div
              role="status"
              className={`rounded-xl px-4 py-3 text-sm font-medium border flex items-center justify-between ${
                errorMsg
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-blue-50 border-[#3563E9]/25 text-[#101828]'
              }`}
            >
              <span>{errorMsg || feedbackMsg}</span>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setFeedbackMsg('');
                }}
                className="p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ---------------- PROJECTS TAB ---------------- */}
          {activeTab === 'projects' && (
            <section className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#101828]/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#101828]">
                    {copy.tabs.projects}
                  </h2>
                  <p className="text-xs text-[#101828]/60 mt-1 tabular-nums">
                    {isAr
                      ? `${projects.length} من أصل ${maxProjects} مشاريع مستخدمة`
                      : `${projects.length} of ${maxProjects} portfolio slots used`}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={projects.length >= maxProjects}
                  onClick={() => setEditingProject({ ...EMPTY_PROJECT_FORM })}
                  className="min-h-[42px] px-4 py-2 bg-[#3563E9] hover:bg-[#2851CC] disabled:opacity-45 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'إضافة مشروع جديد' : 'Add Project'}</span>
                </button>
              </div>

              {/* Project Editor Form */}
              {editingProject && (
                <form
                  onSubmit={handleSaveProject}
                  className="bg-white rounded-2xl border border-[#3563E9]/35 p-6 sm:p-8 space-y-6"
                >
                  <div className="flex items-center justify-between pb-4 border-b border-[#101828]/10">
                    <h3 className="text-base font-semibold text-[#101828]">
                      {editingProject.id
                        ? isAr
                          ? 'تعديل المشروع'
                          : 'Edit Project'
                        : isAr
                          ? 'إضافة مشروع جديد'
                          : 'New Portfolio Project'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingProject(null)}
                      className="p-2 text-[#101828]/60 hover:text-[#101828] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'اسم المشروع (إنجليزي) *' : 'Project Title (English) *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={editingProject.title_en}
                        onChange={(e) =>
                          setEditingProject({ ...editingProject, title_en: e.target.value })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'اسم المشروع (عربي)' : 'Project Title (Arabic)'}
                      </label>
                      <input
                        type="text"
                        dir="rtl"
                        value={editingProject.title_ar}
                        onChange={(e) =>
                          setEditingProject({ ...editingProject, title_ar: e.target.value })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'التصنيف (إنجليزي) *' : 'Category (English) *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={editingProject.category_en}
                        onChange={(e) =>
                          setEditingProject({ ...editingProject, category_en: e.target.value })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'التصنيف (عربي)' : 'Category (Arabic)'}
                      </label>
                      <input
                        type="text"
                        dir="rtl"
                        value={editingProject.category_ar}
                        onChange={(e) =>
                          setEditingProject({ ...editingProject, category_ar: e.target.value })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'وصف المشروع (إنجليزي) *' : 'Description (English) *'}
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={editingProject.description_en}
                        onChange={(e) =>
                          setEditingProject({
                            ...editingProject,
                            description_en: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'وصف المشروع (عربي)' : 'Description (Arabic)'}
                      </label>
                      <textarea
                        rows={4}
                        dir="rtl"
                        value={editingProject.description_ar}
                        onChange={(e) =>
                          setEditingProject({
                            ...editingProject,
                            description_ar: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr
                          ? 'التقنيات المستخدمة (افصل بينها بفاصلة)'
                          : 'Technologies Used (comma-separated)'}
                      </label>
                      <input
                        type="text"
                        placeholder="React, TypeScript, Node.js"
                        value={editingProject.technologies_text}
                        onChange={(e) =>
                          setEditingProject({
                            ...editingProject,
                            technologies_text: e.target.value,
                          })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'رابط المشروع المباشر' : 'Live Project URL'}
                      </label>
                      <input
                        type="url"
                        placeholder="https://..."
                        value={editingProject.live_url}
                        onChange={(e) =>
                          setEditingProject({ ...editingProject, live_url: e.target.value })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                  </div>

                  {/* Cover Image Upload & URL */}
                  <div className="space-y-2.5 pt-2 border-t border-[#101828]/8">
                    <label className="block text-xs font-medium text-[#101828]/80">
                      {isAr ? 'صورة الغلاف' : 'Cover Image'}
                    </label>
                    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                      <input
                        type="text"
                        placeholder="/uploads/... or https://..."
                        value={editingProject.cover_image}
                        onChange={(e) =>
                          setEditingProject({ ...editingProject, cover_image: e.target.value })
                        }
                        className="flex-1 min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                      <label className="min-h-[42px] px-4 py-2 bg-[#F3F5F8] hover:bg-[#E7EBF2] text-[#101828] text-xs font-medium rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap">
                        <Upload className="w-4 h-4" />
                        <span>
                          {uploadingCover
                            ? isAr
                              ? 'جاري الرفع...'
                              : 'Uploading...'
                            : isAr
                              ? 'رفع صورة الغلاف'
                              : 'Upload Cover'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleCoverUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {editingProject.cover_image && (
                      <div className="w-44 aspect-[4/3] rounded-xl overflow-hidden border border-[#101828]/10">
                        <ResilientImage
                          src={editingProject.cover_image}
                          alt="Cover preview"
                        />
                      </div>
                    )}
                  </div>

                  {/* Gallery Images */}
                  <div className="space-y-3 pt-2 border-t border-[#101828]/8">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-medium text-[#101828]/80">
                        {isAr ? 'معرض صور المشروع' : 'Gallery Images'}
                      </label>
                      <label className="min-h-[38px] px-3.5 py-1.5 bg-[#F3F5F8] hover:bg-[#E7EBF2] text-[#101828] text-xs font-medium rounded-lg inline-flex items-center gap-2 cursor-pointer">
                        <ImagePlus className="w-4 h-4" />
                        <span>
                          {uploadingGallery
                            ? isAr
                              ? 'جاري الرفع...'
                              : 'Uploading...'
                            : isAr
                              ? 'رفع صور للمعرض'
                              : 'Upload Gallery Images'}
                        </span>
                        <input
                          type="file"
                          multiple
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleGalleryUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="url"
                        placeholder={
                          isAr ? 'أو أضف رابط صورة مباشر...' : 'Or paste image URL...'
                        }
                        value={newGalleryUrl}
                        onChange={(e) => setNewGalleryUrl(e.target.value)}
                        className="flex-1 min-h-[40px] px-3 py-1.5 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newGalleryUrl.trim()) return;
                          setEditingProject({
                            ...editingProject,
                            gallery_images: [
                              ...editingProject.gallery_images,
                              newGalleryUrl.trim(),
                            ],
                          });
                          setNewGalleryUrl('');
                        }}
                        className="min-h-[40px] px-4 py-1.5 text-xs font-medium border border-[#101828]/15 hover:border-[#3563E9] rounded-lg cursor-pointer"
                      >
                        {isAr ? 'إضافة' : 'Add URL'}
                      </button>
                    </div>

                    {editingProject.gallery_images.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                        {editingProject.gallery_images.map((img, i) => (
                          <div
                            key={`${img}-${i}`}
                            className="relative group rounded-xl overflow-hidden border border-[#101828]/10 aspect-[4/3]"
                          >
                            <ResilientImage src={img} alt={`Gallery ${i + 1}`} />
                            <button
                              type="button"
                              onClick={() =>
                                setEditingProject({
                                  ...editingProject,
                                  gallery_images: editingProject.gallery_images.filter(
                                    (_, idx) => idx !== i,
                                  ),
                                })
                              }
                              aria-label="Remove image"
                              className="absolute top-1.5 end-1.5 w-7 h-7 rounded-full bg-[#101828]/80 text-white flex items-center justify-center hover:bg-red-600 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#101828]/10">
                    <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#101828] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingProject.is_published}
                        onChange={(e) =>
                          setEditingProject({
                            ...editingProject,
                            is_published: e.target.checked,
                          })
                        }
                        className="w-4 h-4 accent-[#3563E9]"
                      />
                      <span>
                        {isAr
                          ? 'نشر المشروع على الموقع العام'
                          : 'Published on public portfolio'}
                      </span>
                    </label>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setEditingProject(null)}
                        className="min-h-[42px] px-4 py-2 text-sm font-medium text-[#101828]/70 hover:text-[#101828] cursor-pointer"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        type="submit"
                        disabled={savingProject}
                        className="min-h-[42px] px-5 py-2 bg-[#3563E9] hover:bg-[#2851CC] text-white text-sm font-medium rounded-lg cursor-pointer"
                      >
                        {savingProject
                          ? isAr
                            ? 'جاري الحفظ...'
                            : 'Saving...'
                          : isAr
                            ? 'حفظ المشروع'
                            : 'Save Project'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Project List */}
              <div className="space-y-3">
                {projects.map((p, index) => (
                  <div
                    key={p.id}
                    className="bg-white rounded-2xl border border-[#101828]/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-20 h-16 rounded-xl overflow-hidden border border-[#101828]/10 shrink-0 bg-[#F3F5F8]">
                        <ResilientImage
                          src={p.cover_image}
                          alt={p.title_en}
                          fallbackTitle={p.title_en}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-[#101828]/55 mb-1">
                          <span className="font-mono tabular-nums">
                            #{String(index + 1).padStart(2, '0')}
                          </span>
                          <span>·</span>
                          <span>{isAr ? p.category_ar : p.category_en}</span>
                          <span>·</span>
                          <span
                            className={
                              p.is_published ? 'text-[#3563E9] font-medium' : 'text-amber-700'
                            }
                          >
                            {p.is_published
                              ? isAr
                                ? 'منشور'
                                : 'Published'
                              : isAr
                                ? 'مسودة'
                                : 'Unpublished'}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-[#101828] truncate">
                          {isAr ? p.title_ar : p.title_en}
                        </h3>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleReorder(index, -1)}
                        aria-label="Move up"
                        className="min-h-[38px] min-w-[38px] border border-[#101828]/12 rounded-lg flex items-center justify-center hover:border-[#3563E9] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={index === projects.length - 1}
                        onClick={() => handleReorder(index, 1)}
                        aria-label="Move down"
                        className="min-h-[38px] min-w-[38px] border border-[#101828]/12 rounded-lg flex items-center justify-center hover:border-[#3563E9] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleTogglePublish(p)}
                        title={p.is_published ? 'Unpublish' : 'Publish'}
                        className="min-h-[38px] px-3 border border-[#101828]/12 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#3563E9] cursor-pointer"
                      >
                        {p.is_published ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {p.is_published
                            ? isAr
                              ? 'إخفاء'
                              : 'Unpublish'
                            : isAr
                              ? 'نشر'
                              : 'Publish'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditProject(p)}
                        className="min-h-[38px] px-3 border border-[#101828]/12 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#3563E9] hover:text-[#3563E9] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تعديل' : 'Edit'}</span>
                      </button>

                      {confirmDeleteProjectId === p.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(p.id)}
                            className="min-h-[38px] px-3 bg-red-600 text-white rounded-lg text-xs font-medium cursor-pointer"
                          >
                            {isAr ? 'تأكيد الحذف' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteProjectId(null)}
                            className="min-h-[38px] px-2.5 border border-[#101828]/15 rounded-lg text-xs cursor-pointer"
                          >
                            {isAr ? 'إلغاء' : 'Cancel'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteProjectId(p.id)}
                          aria-label="Delete project"
                          className="min-h-[38px] min-w-[38px] border border-[#101828]/12 rounded-lg flex items-center justify-center text-[#101828]/60 hover:text-red-600 hover:border-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ---------------- DESIGNS TAB ---------------- */}
          {activeTab === 'designs' && (
            <section className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#101828]/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#101828]">
                    {copy.tabs.designs}
                  </h2>
                  <p className="text-xs text-[#101828]/60 mt-1 tabular-nums">
                    {isAr
                      ? `${designs.length} من أصل ${maxDesigns} تصاميم مضافة`
                      : `${designs.length} of ${maxDesigns} design slots used`}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={designs.length >= maxDesigns}
                  onClick={() => setEditingDesign({ ...EMPTY_DESIGN_FORM })}
                  className="min-h-[42px] px-4 py-2 bg-[#3563E9] hover:bg-[#2851CC] disabled:opacity-45 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'إضافة تصميم جديد' : 'Add Design'}</span>
                </button>
              </div>

              {editingDesign && (
                <form
                  onSubmit={handleSaveDesign}
                  className="bg-white rounded-2xl border border-[#3563E9]/35 p-6 sm:p-8 space-y-6"
                >
                  <div className="flex items-center justify-between pb-4 border-b border-[#101828]/10">
                    <h3 className="text-base font-semibold text-[#101828]">
                      {editingDesign.id
                        ? isAr
                          ? 'تعديل التصميم'
                          : 'Edit Design'
                        : isAr
                          ? 'إضافة تصميم جديد للمعرض'
                          : 'New Showcase Design'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingDesign(null)}
                      className="p-2 text-[#101828]/60 hover:text-[#101828] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-[#101828]/55 me-1">
                      {isAr ? 'تصنيفات سريعة:' : 'Quick presets:'}
                    </span>
                    {[
                      { en: 'Ad & Campaign Design', ar: 'تصميم الإعلانات والحملات' },
                      { en: 'Social Media Ads', ar: 'إعلانات السوشيال ميديا' },
                      { en: 'Brand Identity', ar: 'الهوية البصرية' },
                      { en: 'UI/UX Design', ar: 'تصميم واجهات المستخدم' },
                      { en: 'Web Design', ar: 'تصميم المواقع' },
                    ].map((preset) => (
                      <button
                        key={preset.en}
                        type="button"
                        onClick={() =>
                          setEditingDesign({
                            ...editingDesign,
                            category_en: preset.en,
                            category_ar: preset.ar,
                          })
                        }
                        className={`px-2.5 py-1 text-xs rounded-lg border transition-colors cursor-pointer ${
                          editingDesign.category_en === preset.en
                            ? 'bg-[#3563E9] text-white border-[#3563E9]'
                            : 'bg-[#F3F5F8] text-[#101828]/75 border-[#101828]/10 hover:border-[#3563E9]'
                        }`}
                      >
                        {isAr ? preset.ar : preset.en}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'عنوان التصميم (إنجليزي) *' : 'Design Title (English) *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={editingDesign.title_en}
                        onChange={(e) =>
                          setEditingDesign({ ...editingDesign, title_en: e.target.value })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'عنوان التصميم (عربي)' : 'Design Title (Arabic)'}
                      </label>
                      <input
                        type="text"
                        dir="rtl"
                        value={editingDesign.title_ar}
                        onChange={(e) =>
                          setEditingDesign({ ...editingDesign, title_ar: e.target.value })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'التصنيف (إنجليزي) *' : 'Category (English) *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={editingDesign.category_en}
                        onChange={(e) =>
                          setEditingDesign({ ...editingDesign, category_en: e.target.value })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'التصنيف (عربي)' : 'Category (Arabic)'}
                      </label>
                      <input
                        type="text"
                        dir="rtl"
                        value={editingDesign.category_ar}
                        onChange={(e) =>
                          setEditingDesign({ ...editingDesign, category_ar: e.target.value })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'وصف التصميم (إنجليزي)' : 'Description (English)'}
                      </label>
                      <textarea
                        rows={3}
                        value={editingDesign.description_en}
                        onChange={(e) =>
                          setEditingDesign({
                            ...editingDesign,
                            description_en: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'وصف التصميم (عربي)' : 'Description (Arabic)'}
                      </label>
                      <textarea
                        rows={3}
                        dir="rtl"
                        value={editingDesign.description_ar}
                        onChange={(e) =>
                          setEditingDesign({
                            ...editingDesign,
                            description_ar: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                      {isAr
                        ? 'الأدوات والتخصصات (افصل بينها بفاصلة)'
                        : 'Tools & Disciplines (comma-separated)'}
                    </label>
                    <input
                      type="text"
                      placeholder="Figma, Brand Identity, Art Direction"
                      value={editingDesign.tools_text}
                      onChange={(e) =>
                        setEditingDesign({ ...editingDesign, tools_text: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                    />
                  </div>

                  {/* Design Image Upload & URL */}
                  <div className="space-y-2.5 pt-2 border-t border-[#101828]/8">
                    <label className="block text-xs font-medium text-[#101828]/80">
                      {isAr ? 'صورة التصميم *' : 'Design Image *'}
                    </label>
                    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                      <input
                        type="text"
                        required
                        placeholder="/uploads/... or https://..."
                        value={editingDesign.image_url}
                        onChange={(e) =>
                          setEditingDesign({ ...editingDesign, image_url: e.target.value })
                        }
                        className="flex-1 min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                      <label className="min-h-[42px] px-4 py-2 bg-[#F3F5F8] hover:bg-[#E7EBF2] text-[#101828] text-xs font-medium rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap">
                        <Upload className="w-4 h-4" />
                        <span>
                          {uploadingDesignImg
                            ? isAr
                              ? 'جاري الرفع...'
                              : 'Uploading...'
                            : isAr
                              ? 'رفع صورة التصميم'
                              : 'Upload Image'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleDesignImageUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                    {editingDesign.image_url && (
                      <div className="w-48 aspect-[4/3] rounded-xl overflow-hidden border border-[#101828]/10">
                        <ResilientImage
                          src={editingDesign.image_url}
                          alt="Design preview"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#101828]/10">
                    <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#101828] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingDesign.is_published}
                        onChange={(e) =>
                          setEditingDesign({
                            ...editingDesign,
                            is_published: e.target.checked,
                          })
                        }
                        className="w-4 h-4 accent-[#3563E9]"
                      />
                      <span>
                        {isAr
                          ? 'عرض التصميم في قسم التصاميم بالموقع'
                          : 'Published on public Designs showcase'}
                      </span>
                    </label>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setEditingDesign(null)}
                        className="min-h-[42px] px-4 py-2 text-sm font-medium text-[#101828]/70 hover:text-[#101828] cursor-pointer"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        type="submit"
                        disabled={savingDesign}
                        className="min-h-[42px] px-5 py-2 bg-[#3563E9] hover:bg-[#2851CC] text-white text-sm font-medium rounded-lg cursor-pointer"
                      >
                        {savingDesign
                          ? isAr
                            ? 'جاري الحفظ...'
                            : 'Saving...'
                          : isAr
                            ? 'حفظ التصميم'
                            : 'Save Design'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {designs.map((d, index) => (
                  <div
                    key={d.id}
                    className="bg-white rounded-2xl border border-[#101828]/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-20 h-16 rounded-xl overflow-hidden border border-[#101828]/10 shrink-0 bg-[#F3F5F8]">
                        <ResilientImage
                          src={d.image_url}
                          alt={d.title_en}
                          fallbackTitle={d.title_en}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-[#101828]/55 mb-1">
                          <span className="font-mono tabular-nums">
                            #{String(index + 1).padStart(2, '0')}
                          </span>
                          <span>·</span>
                          <span>{isAr ? d.category_ar : d.category_en}</span>
                          <span>·</span>
                          <span
                            className={
                              d.is_published ? 'text-[#3563E9] font-medium' : 'text-amber-700'
                            }
                          >
                            {d.is_published
                              ? isAr
                                ? 'منشور'
                                : 'Published'
                              : isAr
                                ? 'مسودة'
                                : 'Unpublished'}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-[#101828] truncate">
                          {isAr ? d.title_ar : d.title_en}
                        </h3>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleReorderDesign(index, -1)}
                        aria-label="Move up"
                        className="min-h-[38px] min-w-[38px] border border-[#101828]/12 rounded-lg flex items-center justify-center hover:border-[#3563E9] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={index === designs.length - 1}
                        onClick={() => handleReorderDesign(index, 1)}
                        aria-label="Move down"
                        className="min-h-[38px] min-w-[38px] border border-[#101828]/12 rounded-lg flex items-center justify-center hover:border-[#3563E9] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleDesignPublish(d)}
                        className="min-h-[38px] px-3 border border-[#101828]/12 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#3563E9] cursor-pointer"
                      >
                        {d.is_published ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {d.is_published
                            ? isAr
                              ? 'إخفاء'
                              : 'Unpublish'
                            : isAr
                              ? 'نشر'
                              : 'Publish'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditDesign(d)}
                        className="min-h-[38px] px-3 border border-[#101828]/12 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#3563E9] hover:text-[#3563E9] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تعديل' : 'Edit'}</span>
                      </button>

                      {confirmDeleteDesignId === d.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteDesign(d.id)}
                            className="min-h-[38px] px-3 bg-red-600 text-white rounded-lg text-xs font-medium cursor-pointer"
                          >
                            {isAr ? 'تأكيد الحذف' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDesignId(null)}
                            className="min-h-[38px] px-2.5 border border-[#101828]/15 rounded-lg text-xs cursor-pointer"
                          >
                            {isAr ? 'إلغاء' : 'Cancel'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteDesignId(d.id)}
                          aria-label="Delete design"
                          className="min-h-[38px] min-w-[38px] border border-[#101828]/12 rounded-lg flex items-center justify-center text-[#101828]/60 hover:text-red-600 hover:border-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ---------------- TESTIMONIALS TAB ---------------- */}
          {activeTab === 'testimonials' && (
            <section className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#101828]/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#101828]">
                    {copy.tabs.testimonials}
                  </h2>
                  <p className="text-xs text-[#101828]/60 mt-1 tabular-nums">
                    {isAr
                      ? `${testimonials.length} شهادة عملاء مسجلة`
                      : `${testimonials.length} client testimonials stored`}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setEditingTestimonial({ ...EMPTY_TESTIMONIAL_FORM })}
                  className="min-h-[42px] px-4 py-2 bg-[#3563E9] hover:bg-[#2851CC] text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? 'إضافة رأي عميل' : 'Add Testimonial'}</span>
                </button>
              </div>

              {editingTestimonial && (
                <form
                  onSubmit={handleSaveTestimonial}
                  className="bg-white rounded-2xl border border-[#3563E9]/35 p-6 sm:p-8 space-y-6"
                >
                  <div className="flex items-center justify-between pb-4 border-b border-[#101828]/10">
                    <h3 className="text-base font-semibold text-[#101828]">
                      {editingTestimonial.id
                        ? isAr
                          ? 'تعديل رأي العميل'
                          : 'Edit Testimonial'
                        : isAr
                          ? 'إضافة رأي عميل جديد'
                          : 'New Client Testimonial'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingTestimonial(null)}
                      className="p-2 text-[#101828]/60 hover:text-[#101828] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'اسم العميل (إنجليزي) *' : 'Client Name (English) *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={editingTestimonial.client_name_en}
                        onChange={(e) =>
                          setEditingTestimonial({
                            ...editingTestimonial,
                            client_name_en: e.target.value,
                          })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'اسم العميل (عربي)' : 'Client Name (Arabic)'}
                      </label>
                      <input
                        type="text"
                        dir="rtl"
                        value={editingTestimonial.client_name_ar}
                        onChange={(e) =>
                          setEditingTestimonial({
                            ...editingTestimonial,
                            client_name_ar: e.target.value,
                          })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'المسمى الوظيفي (إنجليزي) *' : 'Role / Title (English) *'}
                      </label>
                      <input
                        type="text"
                        required
                        value={editingTestimonial.role_en}
                        onChange={(e) =>
                          setEditingTestimonial({
                            ...editingTestimonial,
                            role_en: e.target.value,
                          })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'المسمى الوظيفي (عربي)' : 'Role / Title (Arabic)'}
                      </label>
                      <input
                        type="text"
                        dir="rtl"
                        value={editingTestimonial.role_ar}
                        onChange={(e) =>
                          setEditingTestimonial({
                            ...editingTestimonial,
                            role_ar: e.target.value,
                          })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'الشركة / الجهة (إنجليزي)' : 'Company / Organization (English)'}
                      </label>
                      <input
                        type="text"
                        value={editingTestimonial.company_en}
                        onChange={(e) =>
                          setEditingTestimonial({
                            ...editingTestimonial,
                            company_en: e.target.value,
                          })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'الشركة / الجهة (عربي)' : 'Company / Organization (Arabic)'}
                      </label>
                      <input
                        type="text"
                        dir="rtl"
                        value={editingTestimonial.company_ar}
                        onChange={(e) =>
                          setEditingTestimonial({
                            ...editingTestimonial,
                            company_ar: e.target.value,
                          })
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                      {isAr ? 'اسم المشروع المرتبط (اختياري)' : 'Related Project (optional)'}
                    </label>
                    <input
                      type="text"
                      placeholder="Daleelak, LuXa, Vet Care..."
                      value={editingTestimonial.project_name}
                      onChange={(e) =>
                        setEditingTestimonial({
                          ...editingTestimonial,
                          project_name: e.target.value,
                        })
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'نص الشهادة (إنجليزي) *' : 'Client Quote (English) *'}
                      </label>
                      <textarea
                        rows={4}
                        required
                        value={editingTestimonial.quote_en}
                        onChange={(e) =>
                          setEditingTestimonial({
                            ...editingTestimonial,
                            quote_en: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                        {isAr ? 'نص الشهادة (عربي)' : 'Client Quote (Arabic)'}
                      </label>
                      <textarea
                        rows={4}
                        dir="rtl"
                        value={editingTestimonial.quote_ar}
                        onChange={(e) =>
                          setEditingTestimonial({
                            ...editingTestimonial,
                            quote_ar: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#101828]/10">
                    <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[#101828] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingTestimonial.is_published}
                        onChange={(e) =>
                          setEditingTestimonial({
                            ...editingTestimonial,
                            is_published: e.target.checked,
                          })
                        }
                        className="w-4 h-4 accent-[#3563E9]"
                      />
                      <span>
                        {isAr
                          ? 'عرض الشهادة في قسم آراء العملاء بالموقع'
                          : 'Published on public Testimonials section'}
                      </span>
                    </label>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setEditingTestimonial(null)}
                        className="min-h-[42px] px-4 py-2 text-sm font-medium text-[#101828]/70 hover:text-[#101828] cursor-pointer"
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                      <button
                        type="submit"
                        disabled={savingTestimonial}
                        className="min-h-[42px] px-5 py-2 bg-[#3563E9] hover:bg-[#2851CC] text-white text-sm font-medium rounded-lg cursor-pointer"
                      >
                        {savingTestimonial
                          ? isAr
                            ? 'جاري الحفظ...'
                            : 'Saving...'
                          : isAr
                            ? 'حفظ الشهادة'
                            : 'Save Testimonial'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {testimonials.map((t, index) => (
                  <div
                    key={t.id}
                    className="bg-white rounded-2xl border border-[#101828]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#101828]/55">
                        <span className="font-mono tabular-nums">
                          #{String(index + 1).padStart(2, '0')}
                        </span>
                        <span>·</span>
                        <span>{isAr ? t.role_ar : t.role_en}</span>
                        {(isAr ? t.company_ar : t.company_en) && (
                          <>
                            <span>·</span>
                            <span>{isAr ? t.company_ar : t.company_en}</span>
                          </>
                        )}
                        {t.project_name && (
                          <>
                            <span>·</span>
                            <span className="text-[#3563E9] font-medium">{t.project_name}</span>
                          </>
                        )}
                        <span>·</span>
                        <span
                          className={
                            t.is_published ? 'text-[#3563E9] font-medium' : 'text-amber-700'
                          }
                        >
                          {t.is_published
                            ? isAr
                              ? 'منشور'
                              : 'Published'
                            : isAr
                              ? 'مسودة'
                              : 'Unpublished'}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-[#101828]">
                        {isAr ? t.client_name_ar : t.client_name_en}
                      </h3>
                      <p className="text-sm text-[#101828]/75 line-clamp-2">
                        {isAr ? t.quote_ar : t.quote_en}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleTestimonialPublish(t)}
                        className="min-h-[38px] px-3 border border-[#101828]/12 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#3563E9] cursor-pointer"
                      >
                        {t.is_published ? (
                          <EyeOff className="w-3.5 h-3.5" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {t.is_published
                            ? isAr
                              ? 'إخفاء'
                              : 'Unpublish'
                            : isAr
                              ? 'نشر'
                              : 'Publish'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditTestimonial(t)}
                        className="min-h-[38px] px-3 border border-[#101828]/12 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#3563E9] hover:text-[#3563E9] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تعديل' : 'Edit'}</span>
                      </button>

                      {confirmDeleteTestimonialId === t.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteTestimonial(t.id)}
                            className="min-h-[38px] px-3 bg-red-600 text-white rounded-lg text-xs font-medium cursor-pointer"
                          >
                            {isAr ? 'تأكيد الحذف' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTestimonialId(null)}
                            className="min-h-[38px] px-2.5 border border-[#101828]/15 rounded-lg text-xs cursor-pointer"
                          >
                            {isAr ? 'إلغاء' : 'Cancel'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTestimonialId(t.id)}
                          aria-label="Delete testimonial"
                          className="min-h-[38px] min-w-[38px] border border-[#101828]/12 rounded-lg flex items-center justify-center text-[#101828]/60 hover:text-red-600 hover:border-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ---------------- WEBSITE CONTENT TAB ---------------- */}
          {activeTab === 'content' && (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              {/* Brand & Hero */}
              <div className="bg-white rounded-2xl border border-[#101828]/10 p-6 space-y-5">
                <h2 className="text-lg font-semibold text-[#101828]">
                  {isAr ? 'الهوية والقسم الرئيسي' : 'Brand & Hero Content'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      {isAr ? 'اسم الشركة' : 'Company Name'}
                    </label>
                    <input
                      type="text"
                      value={settingsForm.company_name}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, company_name: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      {isAr ? 'صورة القسم الرئيسي' : 'Hero Image URL / Upload'}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={settingsForm.hero_image}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, hero_image: e.target.value })
                        }
                        className="flex-1 min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                      />
                      <label className="min-h-[42px] px-3 bg-[#F3F5F8] rounded-lg inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingHeroImg ? '...' : isAr ? 'رفع' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setUploadingHeroImg(true);
                            const url = await uploadImageFile(f);
                            if (url) setSettingsForm({ ...settingsForm, hero_image: url });
                            setUploadingHeroImg(false);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      Hero Headline (EN)
                    </label>
                    <input
                      type="text"
                      value={settingsForm.hero_title_en}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, hero_title_en: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      Hero Headline (AR)
                    </label>
                    <input
                      type="text"
                      dir="rtl"
                      value={settingsForm.hero_title_ar}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, hero_title_ar: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      Hero Subtitle (EN)
                    </label>
                    <textarea
                      rows={3}
                      value={settingsForm.hero_subtitle_en}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, hero_subtitle_en: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      Hero Subtitle (AR)
                    </label>
                    <textarea
                      rows={3}
                      dir="rtl"
                      value={settingsForm.hero_subtitle_ar}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, hero_subtitle_ar: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {/* About Nexaura */}
              <div className="bg-white rounded-2xl border border-[#101828]/10 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold text-[#101828]">
                    {isAr ? 'معلومات عن الشركة' : 'About Nexaura'}
                  </h2>
                  <label className="min-h-[38px] px-3 bg-[#F3F5F8] rounded-lg inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploadingAboutImg
                        ? '...'
                        : isAr
                          ? 'تغيير صورة عن الشركة'
                          : 'Upload About Image'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        setUploadingAboutImg(true);
                        const url = await uploadImageFile(f);
                        if (url) setSettingsForm({ ...settingsForm, about_image: url });
                        setUploadingAboutImg(false);
                      }}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      Company Intro (EN)
                    </label>
                    <textarea
                      rows={4}
                      value={settingsForm.about_intro_en}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, about_intro_en: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      Company Intro (AR)
                    </label>
                    <textarea
                      rows={4}
                      dir="rtl"
                      value={settingsForm.about_intro_ar}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, about_intro_ar: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      Company Mission (EN)
                    </label>
                    <textarea
                      rows={3}
                      value={settingsForm.about_mission_en}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, about_mission_en: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      Company Mission (AR)
                    </label>
                    <textarea
                      rows={3}
                      dir="rtl"
                      value={settingsForm.about_mission_ar}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, about_mission_ar: e.target.value })
                      }
                      className="w-full px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {/* Services Editor */}
              <div className="bg-white rounded-2xl border border-[#101828]/10 p-6 space-y-5">
                <h2 className="text-lg font-semibold text-[#101828]">
                  {isAr ? 'الخدمات' : 'Services'}
                </h2>
                <div className="space-y-4">
                  {settingsForm.services.map((svc, idx) => (
                    <div
                      key={svc.id}
                      className="p-4 rounded-xl border border-[#101828]/10 bg-[#F3F5F8]/50 grid grid-cols-1 sm:grid-cols-2 gap-3"
                    >
                      <input
                        type="text"
                        value={svc.title_en}
                        placeholder="Title (EN)"
                        onChange={(e) => {
                          const next = [...settingsForm.services];
                          next[idx] = { ...svc, title_en: e.target.value };
                          setSettingsForm({ ...settingsForm, services: next });
                        }}
                        className="min-h-[40px] px-3 py-1.5 text-sm bg-white border border-[#101828]/15 rounded-lg"
                      />
                      <input
                        type="text"
                        dir="rtl"
                        value={svc.title_ar}
                        placeholder="العنوان (عربي)"
                        onChange={(e) => {
                          const next = [...settingsForm.services];
                          next[idx] = { ...svc, title_ar: e.target.value };
                          setSettingsForm({ ...settingsForm, services: next });
                        }}
                        className="min-h-[40px] px-3 py-1.5 text-sm bg-white border border-[#101828]/15 rounded-lg"
                      />
                      <textarea
                        rows={2}
                        value={svc.description_en}
                        placeholder="Description (EN)"
                        onChange={(e) => {
                          const next = [...settingsForm.services];
                          next[idx] = { ...svc, description_en: e.target.value };
                          setSettingsForm({ ...settingsForm, services: next });
                        }}
                        className="px-3 py-1.5 text-sm bg-white border border-[#101828]/15 rounded-lg"
                      />
                      <textarea
                        rows={2}
                        dir="rtl"
                        value={svc.description_ar}
                        placeholder="الوصف (عربي)"
                        onChange={(e) => {
                          const next = [...settingsForm.services];
                          next[idx] = { ...svc, description_ar: e.target.value };
                          setSettingsForm({ ...settingsForm, services: next });
                        }}
                        className="px-3 py-1.5 text-sm bg-white border border-[#101828]/15 rounded-lg"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Process Steps Editor */}
              <div className="bg-white rounded-2xl border border-[#101828]/10 p-6 space-y-5">
                <h2 className="text-lg font-semibold text-[#101828]">
                  {isAr ? 'مراحل العمل' : 'Process Steps'}
                </h2>
                <div className="space-y-4">
                  {settingsForm.process_steps.map((step, idx) => (
                    <div
                      key={step.id}
                      className="p-4 rounded-xl border border-[#101828]/10 bg-[#F3F5F8]/50 grid grid-cols-1 sm:grid-cols-2 gap-3"
                    >
                      <input
                        type="text"
                        value={step.title_en}
                        onChange={(e) => {
                          const next = [...settingsForm.process_steps];
                          next[idx] = { ...step, title_en: e.target.value };
                          setSettingsForm({ ...settingsForm, process_steps: next });
                        }}
                        className="min-h-[40px] px-3 py-1.5 text-sm bg-white border border-[#101828]/15 rounded-lg"
                      />
                      <input
                        type="text"
                        dir="rtl"
                        value={step.title_ar}
                        onChange={(e) => {
                          const next = [...settingsForm.process_steps];
                          next[idx] = { ...step, title_ar: e.target.value };
                          setSettingsForm({ ...settingsForm, process_steps: next });
                        }}
                        className="min-h-[40px] px-3 py-1.5 text-sm bg-white border border-[#101828]/15 rounded-lg"
                      />
                      <textarea
                        rows={2}
                        value={step.description_en}
                        onChange={(e) => {
                          const next = [...settingsForm.process_steps];
                          next[idx] = { ...step, description_en: e.target.value };
                          setSettingsForm({ ...settingsForm, process_steps: next });
                        }}
                        className="px-3 py-1.5 text-sm bg-white border border-[#101828]/15 rounded-lg"
                      />
                      <textarea
                        rows={2}
                        dir="rtl"
                        value={step.description_ar}
                        onChange={(e) => {
                          const next = [...settingsForm.process_steps];
                          next[idx] = { ...step, description_ar: e.target.value };
                          setSettingsForm({ ...settingsForm, process_steps: next });
                        }}
                        className="px-3 py-1.5 text-sm bg-white border border-[#101828]/15 rounded-lg"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Contact Info & Social Media Links */}
              <div className="bg-white rounded-2xl border border-[#101828]/10 p-6 space-y-5">
                <h2 className="text-lg font-semibold text-[#101828]">
                  {isAr
                    ? 'بيانات التواصل وروابط الشبكات الاجتماعية'
                    : 'Contact Info & Social Media Links'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      {isAr ? 'البريد الإلكتروني الرسمي' : 'Contact Email'}
                    </label>
                    <input
                      type="email"
                      value={settingsForm.contact_email}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, contact_email: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      Instagram URL
                    </label>
                    <input
                      type="url"
                      value={settingsForm.instagram_url}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, instagram_url: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      LinkedIn URL
                    </label>
                    <input
                      type="url"
                      value={settingsForm.linkedin_url}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, linkedin_url: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      X (Twitter) URL
                    </label>
                    <input
                      type="url"
                      value={settingsForm.x_url}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, x_url: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      GitHub URL
                    </label>
                    <input
                      type="url"
                      value={settingsForm.github_url}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, github_url: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1">
                      Location (EN / AR)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={settingsForm.location_en}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, location_en: e.target.value })
                        }
                        className="min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                      />
                      <input
                        type="text"
                        dir="rtl"
                        value={settingsForm.location_ar}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, location_ar: e.target.value })
                        }
                        className="min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="min-h-[44px] px-6 py-2.5 bg-[#3563E9] hover:bg-[#2851CC] text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {savingSettings
                      ? isAr
                        ? 'جاري الحفظ...'
                        : 'Saving...'
                      : isAr
                        ? 'حفظ كافة التغييرات'
                        : 'Save All Website Content'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* ---------------- CONTACTS TAB ---------------- */}
          {activeTab === 'contacts' && (
            <section className="space-y-5">
              <div className="bg-white rounded-2xl border border-[#101828]/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#101828]">
                    {copy.tabs.contacts}
                  </h2>
                  <p className="text-xs text-[#101828]/60 mt-1 tabular-nums">
                    {contacts.length} {isAr ? 'رسالة مستلمة' : 'total inquiries'}
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#F3F5F8] rounded-xl w-fit">
                  {(['all', 'new', 'reviewed', 'archived'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setContactFilter(st)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg capitalize cursor-pointer ${
                        contactFilter === st
                          ? 'bg-white text-[#101828] shadow-xs'
                          : 'text-[#101828]/65 hover:text-[#101828]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {filteredContacts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#101828]/10 p-12 text-center text-sm text-[#101828]/60">
                  {isAr ? 'لا توجد طلبات تواصل في هذا القسم.' : 'No contact requests found.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredContacts.map((reqItem) => (
                    <div
                      key={reqItem.id}
                      className="bg-white rounded-2xl border border-[#101828]/10 p-5 sm:p-6 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#101828]/55 mb-1">
                            <span className="font-medium text-[#3563E9]">
                              {reqItem.project_type}
                            </span>
                            <span>·</span>
                            <span className="font-mono tabular-nums">{reqItem.created_at}</span>
                            <span>·</span>
                            <span className="capitalize font-medium text-[#101828]">
                              {reqItem.status}
                            </span>
                          </div>
                          <h3 className="text-base font-semibold text-[#101828]">
                            {reqItem.name}{' '}
                            <span className="font-normal text-sm text-[#101828]/65">
                              ({reqItem.email})
                            </span>
                          </h3>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={reqItem.status}
                            onChange={(e) =>
                              handleContactStatus(
                                reqItem.id,
                                e.target.value as 'new' | 'reviewed' | 'archived',
                              )
                            }
                            className="min-h-[36px] px-2.5 text-xs border border-[#101828]/15 rounded-lg bg-white"
                          >
                            <option value="new">New</option>
                            <option value="reviewed">Reviewed</option>
                            <option value="archived">Archived</option>
                          </select>

                          {confirmDeleteContactId === reqItem.id ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteContact(reqItem.id)}
                              className="min-h-[36px] px-3 bg-red-600 text-white rounded-lg text-xs font-medium cursor-pointer"
                            >
                              {isAr ? 'تأكيد' : 'Confirm'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteContactId(reqItem.id)}
                              aria-label="Delete request"
                              className="min-h-[36px] min-w-[36px] border border-[#101828]/12 rounded-lg flex items-center justify-center text-[#101828]/60 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-sm text-[#101828]/80 leading-relaxed whitespace-pre-line pt-2 border-t border-[#101828]/8">
                        {reqItem.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* ---------------- ANALYTICS TAB ---------------- */}
          {activeTab === 'analytics' && (
            <section className="space-y-6">
              <div className="bg-white rounded-2xl border border-[#101828]/10 p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-[#101828]">
                    {copy.tabs.analytics}
                  </h2>
                  <p className="text-xs text-[#101828]/60 mt-1">
                    {isAr
                      ? 'إحصائيات حقيقية مسجلة من زيارات الموقع وطلبات التواصل.'
                      : 'Live telemetry recorded directly from visitor sessions and inquiries.'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={loadDashboardData}
                    className="min-h-[38px] px-3 border border-[#101828]/15 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#3563E9] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تحديث' : 'Refresh'}</span>
                  </button>
                  {confirmResetAnalytics ? (
                    <button
                      type="button"
                      onClick={handleResetAnalytics}
                      className="min-h-[38px] px-3 bg-red-600 text-white rounded-lg text-xs font-medium cursor-pointer"
                    >
                      {isAr ? 'تأكيد التصفير' : 'Confirm Reset'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmResetAnalytics(true)}
                      className="min-h-[38px] px-3 border border-[#101828]/15 rounded-lg text-xs font-medium text-[#101828]/70 hover:text-red-600 cursor-pointer"
                    >
                      {isAr ? 'تصفير السجل' : 'Reset'}
                    </button>
                  )}
                </div>
              </div>

              {analytics && (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      {
                        label: isAr ? 'مشاهدات الصفحات' : 'Page Views',
                        val: analytics.totalPageViews,
                      },
                      {
                        label: isAr ? 'الزوار الفريدون' : 'Unique Visitors',
                        val: analytics.uniqueVisitors,
                      },
                      {
                        label: isAr ? 'زيارات المشاريع' : 'Project Views',
                        val: analytics.totalProjectViews,
                      },
                      {
                        label: isAr ? 'طلبات التواصل' : 'Inquiries',
                        val: analytics.totalContactSubmissions,
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="bg-white rounded-2xl border border-[#101828]/10 p-5"
                      >
                        <div className="text-xs text-[#101828]/60 mb-2">{stat.label}</div>
                        <div className="font-mono text-3xl font-semibold text-[#101828] tabular-nums">
                          {stat.val}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white rounded-2xl border border-[#101828]/10 p-6">
                      <h3 className="text-sm font-semibold text-[#101828] mb-4">
                        {isAr ? 'المشاريع الأكثر مشاهدة' : 'Most Viewed Projects'}
                      </h3>
                      {analytics.topProjects.length === 0 ? (
                        <p className="text-xs text-[#101828]/55">
                          {isAr ? 'لا توجد بيانات مشاهدة بعد.' : 'No project views recorded yet.'}
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {analytics.topProjects.map((tp) => (
                            <div
                              key={tp.target_id}
                              className="flex items-center justify-between text-sm py-2 border-b border-[#101828]/6 last:border-none"
                            >
                              <span className="font-medium text-[#101828] truncate">
                                {isAr ? tp.title_ar : tp.title_en}
                              </span>
                              <span className="font-mono text-xs text-[#3563E9] tabular-nums shrink-0">
                                {tp.views}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="bg-white rounded-2xl border border-[#101828]/10 p-6">
                      <h3 className="text-sm font-semibold text-[#101828] mb-4">
                        {isAr ? 'الزيارات اليومية (آخر 14 يوماً)' : 'Daily Views (Last 14 Days)'}
                      </h3>
                      {analytics.dailyViews.length === 0 ? (
                        <p className="text-xs text-[#101828]/55">
                          {isAr ? 'لا توجد زيارات يومية مسجلة.' : 'No daily visits recorded yet.'}
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {analytics.dailyViews.map((dv) => (
                            <div
                              key={dv.day}
                              className="flex items-center justify-between text-xs py-1.5 border-b border-[#101828]/6 last:border-none"
                            >
                              <span className="font-mono text-[#101828]/70 tabular-nums">
                                {dv.day}
                              </span>
                              <span className="font-mono font-medium text-[#101828] tabular-nums">
                                {dv.views}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </section>
          )}

          {/* ---------------- SECURITY TAB ---------------- */}
          {activeTab === 'security' && (
            <section className="bg-white rounded-2xl border border-[#101828]/10 p-6 sm:p-8 max-w-xl space-y-5">
              <h2 className="text-lg font-semibold text-[#101828]">
                {isAr ? 'إدارة كلمة مرور المالك' : 'Owner Password Management'}
              </h2>

              {status?.envOverride ? (
                <p className="text-sm text-[#101828]/75 leading-relaxed">
                  {isAr
                    ? 'كلمة المرور مُدارة حالياً عبر متغير البيئة السري ADMIN_PASSCODE على الخادم. لتغييرها، قم بتحديث قيمة ADMIN_PASSCODE في إعدادات الأسرار.'
                    : 'Your owner passcode is currently controlled by the server-side ADMIN_PASSCODE environment secret. Update ADMIN_PASSCODE in Settings -> Secrets to change it.'}
                </p>
              ) : (
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                      {isAr ? 'كلمة المرور الحالية' : 'Current Password'}
                    </label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                      {isAr ? 'كلمة المرور الجديدة' : 'New Password'}
                    </label>
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#101828]/80 mb-1.5">
                      {isAr ? 'تأكيد كلمة المرور الجديدة' : 'Confirm New Password'}
                    </label>
                    <input
                      type="password"
                      required
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 text-sm border border-[#101828]/15 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="min-h-[44px] px-5 py-2.5 bg-[#3563E9] hover:bg-[#2851CC] text-white text-sm font-medium rounded-lg cursor-pointer"
                  >
                    {changingPassword
                      ? isAr
                        ? 'جاري التحديث...'
                        : 'Updating...'
                      : isAr
                        ? 'تحديث كلمة المرور'
                        : 'Update Password'}
                  </button>
                </form>
              )}

              <div className="pt-6 border-t border-[#101828]/10 space-y-3">
                <h3 className="text-base font-semibold text-[#101828]">
                  {isAr ? 'تنزيل كافة ملفات المشروع (ZIP)' : 'Download Complete Project Files (ZIP)'}
                </h3>
                <p className="text-xs text-[#101828]/70 leading-relaxed">
                  {isAr
                    ? 'قم بتنزيل نسخة مضغوطة نظيفة تحتوي على كافة ملفات الواجهة والخادم والصور الجاهزة للنشر بدون قواعد البيانات أو الأسرار.'
                    : 'Download a clean compressed ZIP archive containing all frontend, backend, configuration, and asset files ready for deployment (excludes secrets and local databases).'}
                </p>
                <button
                  type="button"
                  disabled={downloadingZip}
                  onClick={handleDownloadProjectZip}
                  className="min-h-[44px] px-5 py-2.5 bg-[#101828] hover:bg-[#1E293B] disabled:opacity-60 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {downloadingZip
                      ? isAr
                        ? 'جاري تجهيز الملف...'
                        : 'Preparing ZIP...'
                      : isAr
                        ? 'تحميل ملف المشروع (nexaura-portfolio-final.zip)'
                        : 'Download Final Project ZIP'}
                  </span>
                </button>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
