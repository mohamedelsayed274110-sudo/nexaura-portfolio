export type Language = 'en' | 'ar';

export interface Project {
  id: number;
  slug: string;
  title_en: string;
  title_ar: string;
  category_en: string;
  category_ar: string;
  description_en: string;
  description_ar: string;
  cover_image: string;
  gallery_images: string[];
  technologies: string[];
  live_url: string;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface DesignItem {
  id: number;
  title_en: string;
  title_ar: string;
  category_en: string;
  category_ar: string;
  description_en: string;
  description_ar: string;
  image_url: string;
  tools: string[];
  is_published: boolean;
  sort_order: number;
  created_at: string;
}

export interface Testimonial {
  id: number;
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
  sort_order: number;
  created_at: string;
}

export interface ServiceItem {
  id: string;
  icon: 'globe' | 'shopping-bag' | 'smartphone' | 'cpu' | 'layers' | 'sparkles';
  title_en: string;
  title_ar: string;
  description_en: string;
  description_ar: string;
}

export interface ProcessStep {
  id: string;
  number: string;
  title_en: string;
  title_ar: string;
  description_en: string;
  description_ar: string;
}

export interface SiteSettings {
  company_name: string;
  hero_kicker_en: string;
  hero_kicker_ar: string;
  hero_title_en: string;
  hero_title_ar: string;
  hero_subtitle_en: string;
  hero_subtitle_ar: string;
  hero_cta_en: string;
  hero_cta_ar: string;
  hero_image: string;
  about_title_en: string;
  about_title_ar: string;
  about_intro_en: string;
  about_intro_ar: string;
  about_mission_en: string;
  about_mission_ar: string;
  about_image: string;
  services_title_en: string;
  services_title_ar: string;
  services_subtitle_en: string;
  services_subtitle_ar: string;
  services: ServiceItem[];
  portfolio_title_en: string;
  portfolio_title_ar: string;
  portfolio_subtitle_en: string;
  portfolio_subtitle_ar: string;
  process_title_en: string;
  process_title_ar: string;
  process_subtitle_en: string;
  process_subtitle_ar: string;
  process_steps: ProcessStep[];
  contact_title_en: string;
  contact_title_ar: string;
  contact_subtitle_en: string;
  contact_subtitle_ar: string;
  customer_service_cta_en: string;
  customer_service_cta_ar: string;
  contact_email: string;
  contact_phone: string;
  location_en: string;
  location_ar: string;
  instagram_url: string;
  linkedin_url: string;
  x_url: string;
  github_url: string;
}

export interface ContactRequest {
  id: number;
  name: string;
  email: string;
  project_type: string;
  message: string;
  status: 'new' | 'reviewed' | 'archived';
  created_at: string;
}

export interface AnalyticsSummary {
  totalPageViews: number;
  totalProjectViews: number;
  totalContactSubmissions: number;
  uniqueVisitors: number;
  topProjects: Array<{
    target_id: string;
    title_en: string;
    title_ar: string;
    views: number;
  }>;
  dailyViews: Array<{
    day: string;
    views: number;
  }>;
}

export interface AdminStatus {
  configured: boolean;
  envOverride: boolean;
  authenticated: boolean;
}
