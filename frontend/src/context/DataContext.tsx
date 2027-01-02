import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEMO_CUSTOMER_ID,
  DEMO_VENDOR_ID,
  SAMPLE_CHANGE_REQUESTS,
  SAMPLE_DOCUMENTS,
  SAMPLE_EVENTS,
  SAMPLE_NOTIFICATIONS,
  SAMPLE_PAYMENTS,
  SAMPLE_PERMISSIONS,
  SAMPLE_QUOTATIONS,
  SAMPLE_REVIEWS,
  SAMPLE_TICKETS,
  SAMPLE_VENDORS,
} from '../lib/sampleData';
import { generateReferenceCode } from '../lib/format';
import { buildPermissionItemsForEvent } from '../lib/permissionRouter';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import type {
  AppNotification,
  ChangeRequest,
  ChangeRequestType,
  DocumentCategory,
  EventCharacteristicId,
  EventDocument,
  EventRequest,
  EventStatus,
  PaymentRecord,
  PermissionItem,
  PermissionStatus,
  Quotation,
  QuoteLineItem,
  ServiceId,
  SupportTicket,
  TicketCategory,
  TicketStatus,
  VendorProfile,
  VendorReview,
  VerificationStatus,
} from '../types';

const DEMO_STORE_KEY = 'aimarkvent_demo_data_v3';

interface DemoStoreState {
  events: EventRequest[];
  vendors: VendorProfile[];
  quotations: Quotation[];
  changeRequests: ChangeRequest[];
  notifications: AppNotification[];
  documents: EventDocument[];
  permissions: PermissionItem[];
  payments: PaymentRecord[];
  tickets: SupportTicket[];
  reviews: VendorReview[];
}

function getDefaultDemoStore(): DemoStoreState {
  return {
    events: SAMPLE_EVENTS,
    vendors: SAMPLE_VENDORS,
    quotations: SAMPLE_QUOTATIONS,
    changeRequests: SAMPLE_CHANGE_REQUESTS,
    notifications: SAMPLE_NOTIFICATIONS,
    documents: SAMPLE_DOCUMENTS,
    permissions: SAMPLE_PERMISSIONS,
    payments: SAMPLE_PAYMENTS,
    tickets: SAMPLE_TICKETS,
    reviews: SAMPLE_REVIEWS,
  };
}

function readDemoStore(): DemoStoreState {
  try {
    const raw = localStorage.getItem(DEMO_STORE_KEY);
    if (!raw) return getDefaultDemoStore();
    const parsed = JSON.parse(raw) as Partial<DemoStoreState>;
    const defaults = getDefaultDemoStore();
    if (!Array.isArray(parsed.events) || !Array.isArray(parsed.vendors)) {
      return defaults;
    }
    return {
      events: parsed.events,
      vendors: parsed.vendors,
      quotations: parsed.quotations ?? defaults.quotations,
      changeRequests: parsed.changeRequests ?? defaults.changeRequests,
      notifications: parsed.notifications ?? defaults.notifications,
      documents: parsed.documents ?? defaults.documents,
      permissions: parsed.permissions ?? defaults.permissions,
      payments: parsed.payments ?? defaults.payments,
      tickets: parsed.tickets ?? defaults.tickets,
      reviews: parsed.reviews ?? defaults.reviews,
    };
  } catch {
    return getDefaultDemoStore();
  }
}

function writeDemoStore(store: DemoStoreState): void {
  try {
    localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
}

export interface UpsertEventInput {
  id?: string;
  title: string;
  eventType: string;
  eventDate: string;
  eventEndDate?: string;
  mandal: string;
  locality: string;
  venueSetting: 'indoor' | 'outdoor' | 'both';
  venueName?: string;
  guestCount: number;
  characteristics?: EventCharacteristicId[];
  selectedServices: ServiceId[];
  serviceBudgets: Partial<Record<ServiceId, number>>;
  totalPlannedBudget: number;
  notes?: string;
  status: 'draft' | 'submitted';
}

export interface SubmitQuoteInput {
  eventId: string;
  vendorId: string;
  lineItems: QuoteLineItem[];
  terms: string;
  notes?: string;
  validUntil: string;
}

export interface UploadDocumentInput {
  eventId: string;
  title: string;
  category: DocumentCategory;
  file?: File;
}

interface DataContextValue {
  events: EventRequest[];
  vendors: VendorProfile[];
  quotations: Quotation[];
  changeRequests: ChangeRequest[];
  notifications: AppNotification[];
  documents: EventDocument[];
  permissions: PermissionItem[];
  payments: PaymentRecord[];
  tickets: SupportTicket[];
  reviews: VendorReview[];
  loading: boolean;
  error: string | null;
  unreadCount: number;
  refresh: () => Promise<void>;
  saveEvent: (input: UpsertEventInput) => Promise<EventRequest>;
  submitChangeRequest: (
    eventId: string,
    requestType: ChangeRequestType,
    reason: string,
    details?: string
  ) => Promise<void>;
  acceptQuotation: (quotationId: string) => Promise<void>;
  rejectQuotation: (quotationId: string, feedback?: string) => Promise<void>;
  requestQuoteChanges: (quotationId: string, feedback: string) => Promise<void>;
  submitVendorQuotation: (input: SubmitQuoteInput) => Promise<Quotation>;
  uploadDocument: (input: UploadDocumentInput) => Promise<EventDocument>;
  deleteDocument: (docId: string) => Promise<void>;
  downloadDocument: (doc: EventDocument) => Promise<void>;
  respondToPermission: (permissionId: string, response: string) => Promise<void>;
  staffUpdatePermission: (
    permissionId: string,
    status: PermissionStatus,
    clarificationRequest?: string,
    staffNote?: string
  ) => Promise<void>;
  staffVerifyVendor: (vendorId: string, status: VerificationStatus) => Promise<void>;
  createSupportTicket: (
    category: TicketCategory,
    subject: string,
    description: string,
    eventId?: string
  ) => Promise<SupportTicket>;
  staffUpdateTicket: (
    ticketId: string,
    status: TicketStatus,
    staffResponse: string
  ) => Promise<void>;
  submitVendorReview: (
    eventId: string,
    vendorId: string,
    rating: number,
    comment?: string
  ) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  resetDemoData: () => void;
  getVendorById: (id: string) => VendorProfile | undefined;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

function readFileAsDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    if (file.size > 400_000) {
      resolve(undefined);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isDemoMode } = useAuth();

  const [store, setStore] = useState<DemoStoreState>(() => readDemoStore());
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const persistDemo = useCallback((updater: (prev: DemoStoreState) => DemoStoreState) => {
    setStore((prev) => {
      const next = updater(prev);
      writeDemoStore(next);
      return next;
    });
  }, []);

  const refresh = useCallback(async () => {
    if (!user) return;
    setError(null);

    if (isDemoMode || !supabase) {
      setStore(readDemoStore());
      return;
    }

    setLoading(true);
    try {
      const [
        eventsRes,
        vendorsRes,
        quotesRes,
        changesRes,
        notifRes,
        docsRes,
        permsRes,
        paysRes,
        ticketsRes,
        reviewsRes,
      ] = await Promise.all([
        supabase.from('event_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('vendor_profiles').select('*').order('business_name', { ascending: true }),
        supabase.from('quotations').select('*').order('created_at', { ascending: false }),
        supabase.from('change_requests').select('*').order('created_at', { ascending: false }),
        supabase
          .from('notifications')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase.from('event_documents').select('*').order('created_at', { ascending: false }),
        supabase.from('permission_items').select('*').order('created_at', { ascending: true }),
        supabase.from('payment_records').select('*').order('issued_date', { ascending: false }),
        supabase.from('support_tickets').select('*').order('created_at', { ascending: false }),
        supabase.from('vendor_reviews').select('*').order('created_at', { ascending: false }),
      ]);

      if (eventsRes.error) throw eventsRes.error;
      if (vendorsRes.error) throw vendorsRes.error;
      if (quotesRes.error) throw quotesRes.error;

      setStore({
        events: (eventsRes.data ?? []).map((r) => ({
          id: r.id,
          referenceCode: r.reference_code,
          customerId: r.customer_id,
          title: r.title,
          eventType: r.event_type,
          eventDate: r.event_date,
          eventEndDate: r.event_end_date ?? undefined,
          mandal: r.mandal,
          locality: r.locality,
          venueSetting: r.venue_setting,
          venueName: r.venue_name ?? undefined,
          guestCount: r.guest_count,
          selectedServices: r.selected_services ?? [],
          serviceBudgets: r.service_budgets ?? {},
          totalPlannedBudget: Number(r.total_planned_budget ?? 0),
          notes: r.notes ?? undefined,
          status: r.status,
          acceptedQuotationId: r.accepted_quotation_id ?? undefined,
          submittedAt: r.submitted_at ?? undefined,
          createdAt: r.created_at,
          updatedAt: r.updated_at,
          isSample: Boolean(r.is_sample),
        })),
        vendors: (vendorsRes.data ?? []).map((v) => ({
          id: v.id,
          userId: v.user_id ?? undefined,
          businessName: v.business_name,
          businessNameTe: v.business_name_te || v.business_name,
          categoryIds: v.category_labels ?? [],
          mandal: v.mandal,
          aboutEn: v.about ?? '',
          aboutTe: v.about ?? '',
          yearsExperience: v.years_experience ?? 0,
          verificationStatus: v.verification_status,
          verifiedAt: v.verified_at ?? undefined,
          contactPhone: v.contact_phone ?? '',
          contactEmail: v.contact_email ?? '',
          completedEventsCount: 0,
          isSample: Boolean(v.is_sample),
        })),
        quotations: (quotesRes.data ?? []).map((q) => ({
          id: q.id,
          eventId: q.event_id,
          vendorId: q.vendor_id,
          totalPrice: Number(q.total_price),
          includedServices: q.included_services ?? [],
          lineItems: q.line_items ?? [],
          terms: q.terms,
          notes: q.notes ?? undefined,
          customerFeedback: q.customer_feedback ?? undefined,
          validUntil: q.valid_until,
          status: q.status,
          createdAt: q.created_at,
          updatedAt: q.updated_at,
          isSample: Boolean(q.is_sample),
        })),
        changeRequests: (changesRes.data ?? []).map((c) => ({
          id: c.id,
          eventId: c.event_id,
          customerId: c.customer_id,
          requestType: c.request_type,
          reason: c.reason,
          details: c.details ?? undefined,
          status: c.status,
          createdAt: c.created_at,
        })),
        notifications: (notifRes.data ?? []).map((n) => ({
          id: n.id,
          userId: n.user_id,
          eventId: n.event_id ?? undefined,
          type: n.type,
          titleEn: n.title_en,
          titleTe: n.title_te,
          bodyEn: n.body_en,
          bodyTe: n.body_te,
          readAt: n.read_at ?? undefined,
          createdAt: n.created_at,
        })),
        documents: (docsRes.data ?? []).map((d) => ({
          id: d.id,
          eventId: d.event_id,
          ownerId: d.owner_id,
          title: d.title,
          category: d.category,
          fileName: d.file_name,
          storagePath: d.storage_path,
          mimeType: d.mime_type ?? 'application/octet-stream',
          sizeBytes: Number(d.size_bytes ?? 0),
          uploadedByRole: d.uploaded_by_role,
          authorizedNote: d.authorized_note ?? 'Accessible only to you and authorised portal staff.',
          isSample: Boolean(d.is_sample),
          createdAt: d.created_at,
        })),
        permissions: (permsRes.data ?? []).map((p) => ({
          id: p.id,
          eventId: p.event_id,
          customerId: p.customer_id,
          departmentPlaceholderEn: p.department_placeholder_en,
          departmentPlaceholderTe: p.department_placeholder_te,
          purposePlaceholderEn: p.purpose_placeholder_en,
          purposePlaceholderTe: p.purpose_placeholder_te,
          requiredDocs: p.required_docs ?? [],
          status: p.status,
          staffNote: p.staff_note ?? undefined,
          clarificationRequest: p.clarification_request ?? undefined,
          customerResponse: p.customer_response ?? undefined,
          resubmittedAt: p.resubmitted_at ?? undefined,
          isPlaceholder: Boolean(p.is_placeholder),
          isSample: Boolean(p.is_sample),
          updatedAt: p.updated_at,
          createdAt: p.created_at,
        })),
        payments: (paysRes.data ?? []).map((p) => ({
          id: p.id,
          eventId: p.event_id,
          customerId: p.customer_id,
          invoiceNumber: p.invoice_number,
          description: p.description,
          totalAmount: Number(p.total_amount),
          paidAmount: Number(p.paid_amount),
          refundAmount: Number(p.refund_amount),
          paymentStatus: p.payment_status,
          paymentMethodNote: p.payment_method_note ?? '',
          issuedDate: p.issued_date,
          isSample: Boolean(p.is_sample),
          createdAt: p.created_at,
        })),
        tickets: (ticketsRes.data ?? []).map((tk) => ({
          id: tk.id,
          ticketCode: tk.ticket_code,
          customerId: tk.customer_id,
          eventId: tk.event_id ?? undefined,
          category: tk.category,
          subject: tk.subject,
          description: tk.description,
          status: tk.status,
          staffResponse: tk.staff_response ?? undefined,
          isSample: Boolean(tk.is_sample),
          createdAt: tk.created_at,
          updatedAt: tk.updated_at,
        })),
        reviews: (reviewsRes.data ?? []).map((rv) => ({
          id: rv.id,
          eventId: rv.event_id,
          vendorId: rv.vendor_id,
          customerId: rv.customer_id,
          rating: rv.rating,
          comment: rv.comment ?? undefined,
          createdAt: rv.created_at,
        })),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load records.');
    } finally {
      setLoading(false);
    }
  }, [isDemoMode, user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const getVendorById = useCallback(
    (id: string) => store.vendors.find((v) => v.id === id),
    [store.vendors]
  );

  const saveEvent = useCallback(
    async (input: UpsertEventInput): Promise<EventRequest> => {
      const now = new Date().toISOString();
      const customerId = user?.id || DEMO_CUSTOMER_ID;

      if (!isDemoMode && supabase && user) {
        const payload = {
          customer_id: user.id,
          title: input.title,
          event_type: input.eventType,
          event_date: input.eventDate,
          event_end_date: input.eventEndDate || null,
          mandal: input.mandal,
          locality: input.locality,
          venue_setting: input.venueSetting,
          venue_name: input.venueName || null,
          guest_count: input.guestCount,
          selected_services: input.selectedServices,
          service_budgets: input.serviceBudgets,
          total_planned_budget: input.totalPlannedBudget,
          notes: input.notes || null,
          status: input.status,
          submitted_at: input.status === 'submitted' ? now : null,
        };

        const query = input.id
          ? supabase.from('event_requests').update(payload).eq('id', input.id).select().single()
          : supabase
              .from('event_requests')
              .insert({ ...payload, reference_code: generateReferenceCode() })
              .select()
              .single();

        const { data, error: err } = await query;
        if (err) throw err;

        const saved: EventRequest = {
          id: data.id,
          referenceCode: data.reference_code,
          customerId: data.customer_id,
          title: data.title,
          eventType: data.event_type,
          eventDate: data.event_date,
          eventEndDate: data.event_end_date ?? undefined,
          mandal: data.mandal,
          locality: data.locality,
          venueSetting: data.venue_setting,
          venueName: data.venue_name ?? undefined,
          guestCount: data.guest_count,
          selectedServices: data.selected_services,
          serviceBudgets: data.service_budgets,
          totalPlannedBudget: Number(data.total_planned_budget),
          notes: data.notes ?? undefined,
          status: data.status,
          submittedAt: data.submitted_at ?? undefined,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        };
        await refresh();
        return saved;
      }

      let savedEvent!: EventRequest;
      persistDemo((prev) => {
        const existing = input.id ? prev.events.find((e) => e.id === input.id) : undefined;
        savedEvent = {
          id: existing?.id ?? `evt-${Date.now()}`,
          referenceCode: existing?.referenceCode ?? generateReferenceCode(),
          customerId,
          title: input.title,
          eventType: input.eventType,
          eventDate: input.eventDate,
          eventEndDate: input.eventEndDate || undefined,
          mandal: input.mandal,
          locality: input.locality,
          venueSetting: input.venueSetting,
          venueName: input.venueName || undefined,
          guestCount: input.guestCount,
          characteristics: input.characteristics ?? [],
          selectedServices: input.selectedServices,
          serviceBudgets: input.serviceBudgets,
          totalPlannedBudget: input.totalPlannedBudget,
          notes: input.notes || undefined,
          status: input.status,
          submittedAt: input.status === 'submitted' ? existing?.submittedAt || now : undefined,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
          isSample: false,
        };

        const events = existing
          ? prev.events.map((e) => (e.id === existing.id ? savedEvent : e))
          : [savedEvent, ...prev.events];

        // Auto-route preliminary departments to consult based on PDF §7.3–§7.4
        const hasPerm = prev.permissions.some((p) => p.eventId === savedEvent.id);
        const permissions =
          input.status === 'submitted' && !hasPerm
            ? [
                ...prev.permissions,
                ...buildPermissionItemsForEvent({
                  eventId: savedEvent.id,
                  customerId,
                  guestCount: savedEvent.guestCount,
                  venueSetting: savedEvent.venueSetting,
                  eventType: savedEvent.eventType,
                  selectedServices: savedEvent.selectedServices,
                  characteristics: savedEvent.characteristics,
                }),
              ]
            : prev.permissions;

        const notifications =
          input.status === 'submitted'
            ? [
                {
                  id: `notif-${Date.now()}`,
                  userId: DEMO_CUSTOMER_ID,
                  eventId: savedEvent.id,
                  type: 'status_change' as const,
                  titleEn: 'Enquiry submitted',
                  titleTe: 'విచారణ సమర్పించబడింది',
                  bodyEn: `"${savedEvent.title}" is now open for NTR District vendors to send quotations.`,
                  bodyTe: `"${savedEvent.title}" ఇప్పుడు ఎన్టీఆర్ జిల్లా వెండర్ల కొటేషన్ల కోసం సిద్ధంగా ఉంది.`,
                  createdAt: now,
                },
                ...prev.notifications,
              ]
            : prev.notifications;

        return { ...prev, events, permissions, notifications };
      });

      return savedEvent;
    },
    [isDemoMode, persistDemo, refresh, user]
  );

  const submitChangeRequest = useCallback(
    async (eventId: string, requestType: ChangeRequestType, reason: string, details?: string) => {
      const now = new Date().toISOString();

      if (!isDemoMode && supabase && user) {
        const { error: err } = await supabase.from('change_requests').insert({
          event_id: eventId,
          customer_id: user.id,
          request_type: requestType,
          reason,
          details: details || null,
        });
        if (err) throw err;
        await refresh();
        return;
      }

      persistDemo((prev) => {
        const event = prev.events.find((e) => e.id === eventId);
        const newReq: ChangeRequest = {
          id: `chg-${Date.now()}`,
          eventId,
          customerId: user?.id || DEMO_CUSTOMER_ID,
          requestType,
          reason,
          details,
          status: 'open',
          createdAt: now,
        };

        const nextEvents =
          requestType === 'cancellation'
            ? prev.events.map((e) =>
                e.id === eventId ? { ...e, status: 'cancelled' as EventStatus, updatedAt: now } : e
              )
            : prev.events;

        const nextPayments =
          requestType === 'cancellation'
            ? prev.payments.map((p) =>
                p.eventId === eventId && p.paidAmount > 0
                  ? { ...p, paymentStatus: 'refund_pending' as const }
                  : p
              )
            : prev.payments;

        const notif: AppNotification = {
          id: `notif-${Date.now()}`,
          userId: DEMO_CUSTOMER_ID,
          eventId,
          type: 'change_request',
          titleEn: requestType === 'cancellation' ? 'Cancellation requested' : 'Change requested',
          titleTe:
            requestType === 'cancellation' ? 'రద్దు అభ్యర్థన నమోదైంది' : 'మార్పు అభ్యర్థన నమోదైంది',
          bodyEn: `${event?.title ?? 'Event'}: ${reason}`,
          bodyTe: `${event?.title ?? 'ఈవెంట్'}: ${reason}`,
          createdAt: now,
        };

        return {
          ...prev,
          events: nextEvents,
          payments: nextPayments,
          changeRequests: [newReq, ...prev.changeRequests],
          notifications: [notif, ...prev.notifications],
        };
      });
    },
    [isDemoMode, persistDemo, refresh, user]
  );

  const acceptQuotation = useCallback(
    async (quotationId: string) => {
      const now = new Date().toISOString();

      if (!isDemoMode && supabase && user) {
        const target = store.quotations.find((q) => q.id === quotationId);
        if (!target) return;
        await supabase.from('quotations').update({ status: 'accepted' }).eq('id', quotationId);
        await supabase
          .from('quotations')
          .update({ status: 'rejected' })
          .eq('event_id', target.eventId)
          .neq('id', quotationId)
          .eq('status', 'pending');
        await supabase
          .from('event_requests')
          .update({ status: 'confirmed', accepted_quotation_id: quotationId })
          .eq('id', target.eventId);
        await refresh();
        return;
      }

      persistDemo((prev) => {
        const target = prev.quotations.find((q) => q.id === quotationId);
        if (!target) return prev;
        const vendor = prev.vendors.find((v) => v.id === target.vendorId);
        const event = prev.events.find((e) => e.id === target.eventId);

        const nextQuotes = prev.quotations.map((q) => {
          if (q.id === quotationId) return { ...q, status: 'accepted' as const, updatedAt: now };
          if (q.eventId === target.eventId && q.status === 'pending') {
            return { ...q, status: 'rejected' as const, updatedAt: now };
          }
          return q;
        });

        const nextEvents = prev.events.map((e) =>
          e.id === target.eventId
            ? {
                ...e,
                status: 'confirmed' as EventStatus,
                acceptedQuotationId: quotationId,
                updatedAt: now,
              }
            : e
        );

        const hasInvoice = prev.payments.some((p) => p.eventId === target.eventId);
        const nextPayments = hasInvoice
          ? prev.payments.map((p) =>
              p.eventId === target.eventId
                ? {
                    ...p,
                    totalAmount: target.totalPrice,
                    description: `${event?.title ?? 'Event'} — ${vendor?.businessName ?? 'Vendor'}`,
                  }
                : p
            )
          : [
              {
                id: `pay-${Date.now()}`,
                eventId: target.eventId,
                customerId: DEMO_CUSTOMER_ID,
                invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
                description: `${event?.title ?? 'Event'} — ${vendor?.businessName ?? 'Vendor'}`,
                totalAmount: target.totalPrice,
                paidAmount: 0,
                refundAmount: 0,
                paymentStatus: 'pending' as const,
                paymentMethodNote: 'Offline payment only — online payment not enabled yet',
                issuedDate: now.slice(0, 10),
                isSample: false,
                createdAt: now,
              },
              ...prev.payments,
            ];

        const notif: AppNotification = {
          id: `notif-${Date.now()}`,
          userId: DEMO_CUSTOMER_ID,
          eventId: target.eventId,
          type: 'status_change',
          titleEn: 'Event confirmed',
          titleTe: 'ఈవెంట్ నిర్ధారించబడింది',
          bodyEn: `You accepted the quotation from ${vendor?.businessName ?? 'vendor'} for "${event?.title ?? 'your event'}".`,
          bodyTe: `"${event?.title ?? 'మీ ఈవెంట్'}" కోసం ${vendor?.businessNameTe ?? 'వెండర్'} కొటేషన్‌ను ఆమోదించారు.`,
          createdAt: now,
        };

        return {
          ...prev,
          events: nextEvents,
          quotations: nextQuotes,
          payments: nextPayments,
          notifications: [notif, ...prev.notifications],
        };
      });
    },
    [isDemoMode, persistDemo, refresh, store.quotations, user]
  );

  const rejectQuotation = useCallback(
    async (quotationId: string, feedback?: string) => {
      const now = new Date().toISOString();

      if (!isDemoMode && supabase && user) {
        await supabase
          .from('quotations')
          .update({ status: 'rejected', customer_feedback: feedback || null })
          .eq('id', quotationId);
        await refresh();
        return;
      }

      persistDemo((prev) => ({
        ...prev,
        quotations: prev.quotations.map((q) =>
          q.id === quotationId
            ? {
                ...q,
                status: 'rejected',
                customerFeedback: feedback || q.customerFeedback,
                updatedAt: now,
              }
            : q
        ),
      }));
    },
    [isDemoMode, persistDemo, refresh, user]
  );

  const requestQuoteChanges = useCallback(
    async (quotationId: string, feedback: string) => {
      const now = new Date().toISOString();

      if (!isDemoMode && supabase && user) {
        await supabase
          .from('quotations')
          .update({ status: 'changes_requested', customer_feedback: feedback })
          .eq('id', quotationId);
        await refresh();
        return;
      }

      persistDemo((prev) => {
        const target = prev.quotations.find((q) => q.id === quotationId);
        const vendor = prev.vendors.find((v) => v.id === target?.vendorId);
        const notif: AppNotification = {
          id: `notif-${Date.now()}`,
          userId: DEMO_CUSTOMER_ID,
          eventId: target?.eventId,
          type: 'quote_action',
          titleEn: 'Change request sent',
          titleTe: 'మార్పు అభ్యర్థన పంపబడింది',
          bodyEn: `Asked ${vendor?.businessName ?? 'vendor'} for quote updates.`,
          bodyTe: `${vendor?.businessNameTe ?? 'వెండర్'} నుండి కొటేషన్ మార్పులు కోరారు.`,
          createdAt: now,
        };
        return {
          ...prev,
          quotations: prev.quotations.map((q) =>
            q.id === quotationId
              ? { ...q, status: 'changes_requested', customerFeedback: feedback, updatedAt: now }
              : q
          ),
          notifications: [notif, ...prev.notifications],
        };
      });
    },
    [isDemoMode, persistDemo, refresh, user]
  );

  const submitVendorQuotation = useCallback(
    async (input: SubmitQuoteInput): Promise<Quotation> => {
      const now = new Date().toISOString();
      const totalPrice = input.lineItems.reduce((sum, li) => sum + (Number(li.amount) || 0), 0);
      const includedServices = Array.from(new Set(input.lineItems.map((li) => li.serviceId)));

      if (!isDemoMode && supabase && user) {
        const { data, error: err } = await supabase
          .from('quotations')
          .upsert(
            {
              event_id: input.eventId,
              vendor_id: input.vendorId,
              total_price: totalPrice,
              included_services: includedServices,
              line_items: input.lineItems,
              terms: input.terms,
              notes: input.notes || null,
              valid_until: input.validUntil,
              status: 'pending',
            },
            { onConflict: 'event_id,vendor_id' }
          )
          .select()
          .single();
        if (err) throw err;
        await refresh();
        return {
          id: data.id,
          eventId: data.event_id,
          vendorId: data.vendor_id,
          totalPrice: Number(data.total_price),
          includedServices: data.included_services,
          lineItems: data.line_items,
          terms: data.terms,
          notes: data.notes ?? undefined,
          validUntil: data.valid_until,
          status: data.status,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        };
      }

      let saved!: Quotation;
      persistDemo((prev) => {
        const existing = prev.quotations.find(
          (q) => q.eventId === input.eventId && q.vendorId === input.vendorId
        );
        const vendor = prev.vendors.find((v) => v.id === input.vendorId);
        const event = prev.events.find((e) => e.id === input.eventId);

        saved = {
          id: existing?.id ?? `q-${Date.now()}`,
          eventId: input.eventId,
          vendorId: input.vendorId || DEMO_VENDOR_ID,
          totalPrice,
          includedServices,
          lineItems: input.lineItems,
          terms: input.terms,
          notes: input.notes || undefined,
          customerFeedback: existing?.customerFeedback,
          validUntil: input.validUntil,
          status: 'pending',
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
          isSample: false,
        };

        const quotations = existing
          ? prev.quotations.map((q) => (q.id === existing.id ? saved : q))
          : [saved, ...prev.quotations];

        const events = prev.events.map((e) =>
          e.id === input.eventId && e.status === 'submitted'
            ? { ...e, status: 'quotes_received' as EventStatus, updatedAt: now }
            : e
        );

        const notif: AppNotification = {
          id: `notif-${Date.now()}`,
          userId: DEMO_CUSTOMER_ID,
          eventId: input.eventId,
          type: 'new_quotation',
          titleEn: existing ? 'Quotation updated' : 'New quotation received',
          titleTe: existing ? 'కొటేషన్ సవరించబడింది' : 'కొత్త కొటేషన్ వచ్చింది',
          bodyEn: `${vendor?.businessName ?? 'A vendor'} ${existing ? 'updated their' : 'sent a'} quotation for "${event?.title ?? 'your event'}".`,
          bodyTe: `"${event?.title ?? 'మీ ఈవెంట్'}" కోసం ${vendor?.businessNameTe ?? 'వెండర్'} కొటేషన్ ${existing ? 'సవరించారు' : 'పంపారు'}.`,
          createdAt: now,
        };

        return {
          ...prev,
          events,
          quotations,
          notifications: [notif, ...prev.notifications],
        };
      });

      return saved;
    },
    [isDemoMode, persistDemo, refresh, user]
  );

  // ----- STAGE 2: DOCUMENTS -----
  const uploadDocument = useCallback(
    async (input: UploadDocumentInput): Promise<EventDocument> => {
      const now = new Date().toISOString();
      const ownerId = user?.id || DEMO_CUSTOMER_ID;
      const fileName = input.file?.name || `${input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
      const storagePath = `${ownerId}/${input.eventId}/${Date.now()}-${fileName}`;

      if (!isDemoMode && supabase && user && input.file) {
        const { error: uploadErr } = await supabase.storage
          .from('event-documents')
          .upload(storagePath, input.file, { upsert: false });
        if (uploadErr) throw uploadErr;

        const { data, error: dbErr } = await supabase
          .from('event_documents')
          .insert({
            event_id: input.eventId,
            owner_id: user.id,
            title: input.title,
            category: input.category,
            file_name: fileName,
            storage_path: storagePath,
            mime_type: input.file.type || 'application/octet-stream',
            size_bytes: input.file.size,
            uploaded_by_role: user.role,
          })
          .select()
          .single();
        if (dbErr) throw dbErr;
        await refresh();
        return {
          id: data.id,
          eventId: data.event_id,
          ownerId: data.owner_id,
          title: data.title,
          category: data.category,
          fileName: data.file_name,
          storagePath: data.storage_path,
          mimeType: data.mime_type,
          sizeBytes: Number(data.size_bytes),
          uploadedByRole: data.uploaded_by_role,
          authorizedNote: data.authorized_note,
          createdAt: data.created_at,
        };
      }

      const dataUrl = input.file ? await readFileAsDataUrl(input.file) : undefined;
      const newDoc: EventDocument = {
        id: `doc-${Date.now()}`,
        eventId: input.eventId,
        ownerId,
        title: input.title,
        category: input.category,
        fileName,
        storagePath,
        mimeType: input.file?.type || 'text/plain',
        sizeBytes: input.file?.size || 1024,
        uploadedByRole: user?.role || 'customer',
        authorizedNote: 'Accessible only to you and authorised portal staff.',
        dataUrl,
        isSample: false,
        createdAt: now,
      };
      persistDemo((prev) => ({
        ...prev,
        documents: [newDoc, ...prev.documents],
      }));
      return newDoc;
    },
    [isDemoMode, persistDemo, refresh, user]
  );

  const deleteDocument = useCallback(
    async (docId: string) => {
      const target = store.documents.find((d) => d.id === docId);
      if (!target) return;
      if (!isDemoMode && supabase && user) {
        await supabase.storage.from('event-documents').remove([target.storagePath]);
        await supabase.from('event_documents').delete().eq('id', docId);
        await refresh();
        return;
      }
      persistDemo((prev) => ({
        ...prev,
        documents: prev.documents.filter((d) => d.id !== docId),
      }));
    },
    [isDemoMode, persistDemo, refresh, store.documents, user]
  );

  const downloadDocument = useCallback(
    async (doc: EventDocument) => {
      if (!isDemoMode && supabase && user) {
        const { data, error: dlErr } = await supabase.storage
          .from('event-documents')
          .createSignedUrl(doc.storagePath, 60);
        if (dlErr || !data?.signedUrl) throw dlErr || new Error('Download unavailable.');
        window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
        return;
      }

      if (doc.dataUrl) {
        const a = document.createElement('a');
        a.href = doc.dataUrl;
        a.download = doc.fileName;
        a.click();
        return;
      }

      const content = [
        'AI MARKVENT Customer Portal — Document Record',
        `Title: ${doc.title}`,
        `Category: ${doc.category}`,
        `File: ${doc.fileName}`,
        `Uploaded: ${doc.createdAt}`,
        `Access: ${doc.authorizedNote}`,
        '',
        doc.isSample ? 'NOTE: Clearly marked sample placeholder record.' : '',
      ].join('\n');
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.fileName;
      a.click();
      URL.revokeObjectURL(url);
    },
    [isDemoMode, user]
  );

  // ----- STAGE 2: PERMISSIONS -----
  const respondToPermission = useCallback(
    async (permissionId: string, response: string) => {
      const now = new Date().toISOString();
      if (!isDemoMode && supabase && user) {
        const { error: err } = await supabase
          .from('permission_items')
          .update({
            customer_response: response,
            status: 'resubmitted',
            resubmitted_at: now,
          })
          .eq('id', permissionId);
        if (err) throw err;
        await refresh();
        return;
      }

      persistDemo((prev) => {
        const target = prev.permissions.find((p) => p.id === permissionId);
        const notif: AppNotification = {
          id: `notif-${Date.now()}`,
          userId: DEMO_CUSTOMER_ID,
          eventId: target?.eventId,
          type: 'permission_update',
          titleEn: 'Permission resubmitted',
          titleTe: 'అనుమతి వివరణ మళ్లీ సమర్పించబడింది',
          bodyEn: `Your response for ${target?.departmentPlaceholderEn ?? 'permission item'} was recorded for staff review.`,
          bodyTe: `${target?.departmentPlaceholderTe ?? 'అనుమతి'} కోసం మీ వివరణ నమోదైంది.`,
          createdAt: now,
        };
        return {
          ...prev,
          permissions: prev.permissions.map((p) =>
            p.id === permissionId
              ? {
                  ...p,
                  customerResponse: response,
                  status: 'resubmitted',
                  resubmittedAt: now,
                  auditTrail: [
                    ...(p.auditTrail ?? []),
                    {
                      id: `aud-${Date.now()}`,
                      at: now,
                      actor: 'customer',
                      actionEn: `Customer responded and resubmitted: "${response.slice(0, 80)}${response.length > 80 ? '…' : ''}"`,
                      actionTe: `కస్టమర్ వివరణ ఇచ్చి మళ్లీ సమర్పించారు.`,
                    },
                  ],
                  updatedAt: now,
                }
              : p
          ),
          notifications: [notif, ...prev.notifications],
        };
      });
    },
    [isDemoMode, persistDemo, refresh, user]
  );

  const staffUpdatePermission = useCallback(
    async (
      permissionId: string,
      status: PermissionStatus,
      clarificationRequest?: string,
      staffNote?: string
    ) => {
      const now = new Date().toISOString();
      if (!isDemoMode && supabase && user) {
        const { error: err } = await supabase
          .from('permission_items')
          .update({
            status,
            clarification_request: clarificationRequest || null,
            staff_note: staffNote || null,
          })
          .eq('id', permissionId);
        if (err) throw err;
        await refresh();
        return;
      }

      persistDemo((prev) => {
        const target = prev.permissions.find((p) => p.id === permissionId);
        const notif: AppNotification = {
          id: `notif-${Date.now()}`,
          userId: DEMO_CUSTOMER_ID,
          eventId: target?.eventId,
          type: 'permission_update',
          titleEn: 'Permission status updated',
          titleTe: 'అనుమతి స్థితి అప్‌డేట్ అయింది',
          bodyEn: `${target?.departmentPlaceholderEn ?? 'Permission'} is now "${status.replace('_', ' ')}".`,
          bodyTe: `${target?.departmentPlaceholderTe ?? 'అనుమతి'} స్థితి "${status.replace('_', ' ')}" గా మారింది.`,
          createdAt: now,
        };
        return {
          ...prev,
          permissions: prev.permissions.map((p) =>
            p.id === permissionId
              ? {
                  ...p,
                  status,
                  clarificationRequest: clarificationRequest ?? p.clarificationRequest,
                  staffNote: staffNote ?? p.staffNote,
                  auditTrail: [
                    ...(p.auditTrail ?? []),
                    {
                      id: `aud-${Date.now()}`,
                      at: now,
                      actor: 'staff',
                      actionEn: `Status updated to "${status.replace('_', ' ')}"${clarificationRequest ? ` — clarification noted` : ''}.`,
                      actionTe: `స్థితి "${status.replace('_', ' ')}" గా అప్‌డేట్ చేయబడింది.`,
                    },
                  ],
                  updatedAt: now,
                }
              : p
          ),
          notifications: [notif, ...prev.notifications],
        };
      });
    },
    [isDemoMode, persistDemo, refresh, user]
  );

  // ----- STAGE 2: STAFF VENDOR VERIFICATION -----
  const staffVerifyVendor = useCallback(
    async (vendorId: string, status: VerificationStatus) => {
      const now = new Date().toISOString();
      if (!isDemoMode && supabase && user) {
        const { error: err } = await supabase
          .from('vendor_profiles')
          .update({
            verification_status: status,
            verified_at: status === 'verified' ? now : null,
          })
          .eq('id', vendorId);
        if (err) throw err;
        await refresh();
        return;
      }

      persistDemo((prev) => ({
        ...prev,
        vendors: prev.vendors.map((v) =>
          v.id === vendorId
            ? {
                ...v,
                verificationStatus: status,
                verifiedAt: status === 'verified' ? now : undefined,
              }
            : v
        ),
      }));
    },
    [isDemoMode, persistDemo, refresh, user]
  );

  // ----- STAGE 2: SUPPORT TICKETS -----
  const createSupportTicket = useCallback(
    async (
      category: TicketCategory,
      subject: string,
      description: string,
      eventId?: string
    ): Promise<SupportTicket> => {
      const now = new Date().toISOString();
      const ticketCode = `SUP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      if (!isDemoMode && supabase && user) {
        const { data, error: err } = await supabase
          .from('support_tickets')
          .insert({
            ticket_code: ticketCode,
            customer_id: user.id,
            event_id: eventId || null,
            category,
            subject,
            description,
          })
          .select()
          .single();
        if (err) throw err;
        await refresh();
        return {
          id: data.id,
          ticketCode: data.ticket_code,
          customerId: data.customer_id,
          eventId: data.event_id ?? undefined,
          category: data.category,
          subject: data.subject,
          description: data.description,
          status: data.status,
          staffResponse: data.staff_response ?? undefined,
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        };
      }

      const newTicket: SupportTicket = {
        id: `tkt-${Date.now()}`,
        ticketCode,
        customerId: user?.id || DEMO_CUSTOMER_ID,
        eventId: eventId || undefined,
        category,
        subject,
        description,
        status: 'open',
        isSample: false,
        createdAt: now,
        updatedAt: now,
      };
      persistDemo((prev) => ({
        ...prev,
        tickets: [newTicket, ...prev.tickets],
      }));
      return newTicket;
    },
    [isDemoMode, persistDemo, refresh, user]
  );

  const staffUpdateTicket = useCallback(
    async (ticketId: string, status: TicketStatus, staffResponse: string) => {
      const now = new Date().toISOString();
      if (!isDemoMode && supabase && user) {
        const { error: err } = await supabase
          .from('support_tickets')
          .update({ status, staff_response: staffResponse })
          .eq('id', ticketId);
        if (err) throw err;
        await refresh();
        return;
      }

      persistDemo((prev) => {
        const target = prev.tickets.find((tk) => tk.id === ticketId);
        const notif: AppNotification = {
          id: `notif-${Date.now()}`,
          userId: DEMO_CUSTOMER_ID,
          eventId: target?.eventId,
          type: 'support_update',
          titleEn: 'Support ticket updated',
          titleTe: 'సహాయ అభ్యర్థన అప్‌డేట్ అయింది',
          bodyEn: `${target?.ticketCode ?? 'Ticket'}: ${staffResponse}`,
          bodyTe: `${target?.ticketCode ?? 'టికెట్'}: ${staffResponse}`,
          createdAt: now,
        };
        return {
          ...prev,
          tickets: prev.tickets.map((tk) =>
            tk.id === ticketId ? { ...tk, status, staffResponse, updatedAt: now } : tk
          ),
          notifications: [notif, ...prev.notifications],
        };
      });
    },
    [isDemoMode, persistDemo, refresh, user]
  );

  // ----- STAGE 2: VENDOR REVIEWS -----
  const submitVendorReview = useCallback(
    async (eventId: string, vendorId: string, rating: number, comment?: string) => {
      const now = new Date().toISOString();
      const customerId = user?.id || DEMO_CUSTOMER_ID;

      if (!isDemoMode && supabase && user) {
        const { error: err } = await supabase.from('vendor_reviews').upsert(
          {
            event_id: eventId,
            vendor_id: vendorId,
            customer_id: user.id,
            rating,
            comment: comment || null,
          },
          { onConflict: 'event_id,vendor_id,customer_id' }
        );
        if (err) throw err;
        await refresh();
        return;
      }

      persistDemo((prev) => {
        const existing = prev.reviews.find(
          (r) => r.eventId === eventId && r.vendorId === vendorId && r.customerId === customerId
        );
        const saved: VendorReview = {
          id: existing?.id ?? `rev-${Date.now()}`,
          eventId,
          vendorId,
          customerId,
          rating,
          comment: comment || undefined,
          createdAt: now,
        };
        const reviews = existing
          ? prev.reviews.map((r) => (r.id === existing.id ? saved : r))
          : [saved, ...prev.reviews];
        return { ...prev, reviews };
      });
    },
    [isDemoMode, persistDemo, refresh, user]
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      const now = new Date().toISOString();
      if (!isDemoMode && supabase && user) {
        await supabase.from('notifications').update({ read_at: now }).eq('id', notificationId);
        await refresh();
        return;
      }
      persistDemo((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === notificationId ? { ...n, readAt: n.readAt || now } : n
        ),
      }));
    },
    [isDemoMode, persistDemo, refresh, user]
  );

  const markAllNotificationsRead = useCallback(async () => {
    const now = new Date().toISOString();
    if (!isDemoMode && supabase && user) {
      await supabase
        .from('notifications')
        .update({ read_at: now })
        .eq('user_id', user.id)
        .is('read_at', null);
      await refresh();
      return;
    }
    persistDemo((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, readAt: n.readAt || now })),
    }));
  }, [isDemoMode, persistDemo, refresh, user]);

  const resetDemoData = useCallback(() => {
    const fresh = getDefaultDemoStore();
    writeDemoStore(fresh);
    setStore(fresh);
  }, []);

  const unreadCount = store.notifications.filter((n) => !n.readAt).length;

  return (
    <DataContext.Provider
      value={{
        events: store.events,
        vendors: store.vendors,
        quotations: store.quotations,
        changeRequests: store.changeRequests,
        notifications: store.notifications,
        documents: store.documents,
        permissions: store.permissions,
        payments: store.payments,
        tickets: store.tickets,
        reviews: store.reviews,
        loading,
        error,
        unreadCount,
        refresh,
        saveEvent,
        submitChangeRequest,
        acceptQuotation,
        rejectQuotation,
        requestQuoteChanges,
        submitVendorQuotation,
        uploadDocument,
        deleteDocument,
        downloadDocument,
        respondToPermission,
        staffUpdatePermission,
        staffVerifyVendor,
        createSupportTicket,
        staffUpdateTicket,
        submitVendorReview,
        markNotificationRead,
        markAllNotificationsRead,
        resetDemoData,
        getVendorById,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
