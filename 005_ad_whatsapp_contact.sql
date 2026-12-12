-- Kurdistan patente: editable advertising WhatsApp contact
-- Run after 003_page1_ads_storage.sql. Safe to run more than once.
alter table public.kp_page1_settings
  add column if not exists advertising_whatsapp_number text;

comment on column public.kp_page1_settings.advertising_whatsapp_number
  is 'International WhatsApp number for advertising enquiries; digits only, country code included.';

-- Keep this setting admin-write-only through the existing RLS policies on kp_page1_settings.
