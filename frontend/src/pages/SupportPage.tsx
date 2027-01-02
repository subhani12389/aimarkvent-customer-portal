import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  MessageSquarePlus,
  Send,
  Star,
  User,
} from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { TicketStatusBadge } from '../components/ui/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useLang } from '../i18n/LangContext';
import { formatDate } from '../lib/format';
import type { CustomerSegment, Language, TicketCategory } from '../types';

const FAQ_ITEMS = [
  {
    qEn: 'Is submitting an event requirement a confirmed booking?',
    qTe: 'ఈవెంట్ వివరాలను సమర్పించడం నిర్ధారించిన బుకింగ్ అవుతుందా?',
    aEn: 'No. Submitting sends an enquiry so NTR District vendors can prepare itemized quotations. Your event moves to Confirmed only after you accept a quotation.',
    aTe: 'కాదు. మీరు సమర్పించే వివరాలు విచారణ మాత్రమే. మీరు ఒక వెండర్ కొటేషన్‌ను ఆమోదించిన తర్వాతే బుకింగ్ నిర్ధారించబడుతుంది.',
  },
  {
    qEn: 'Can other customers see my enquiries, quotations, or documents?',
    qTe: 'నా విచారణలు, కొటేషన్లు లేదా డాక్యుమెంట్లను ఇతర కస్టమర్లు చూడగలరా?',
    aEn: 'No. Supabase Row-Level Security (RLS) ensures every customer sees only their own records. Private documents are accessible only to you and authorised portal staff.',
    aTe: 'లేదు. Supabase Row-Level Security (RLS) ద్వారా ప్రతి కస్టమర్ తమ సొంత రికార్డులను మాత్రమే చూడగలరు.',
  },
  {
    qEn: 'Does AI MARKVENT approve government permissions?',
    qTe: 'AI MARKVENT ప్రభుత్వ అనుమతులను ఆమోదిస్తుందా?',
    aEn: 'No. The portal helps prepare and track applications. Approval is given only by the competent authority. Always confirm exact requirements with each department.',
    aTe: 'లేదు. ఈ పోర్టల్ దరఖాస్తులను సిద్ధం చేయడానికి మరియు ట్రాక్ చేయడానికి మాత్రమే సహాయపడుతుంది. ఆమోదం సమర్థ అధికారులదే.',
  },
  {
    qEn: 'Can I pay online through the portal?',
    qTe: 'పోర్టల్ ద్వారా ఆన్‌లైన్‌లో చెల్లించవచ్చా?',
    aEn: 'Not yet. Online payments will be added in a future phase after payment and refund rules are finalised.',
    aTe: 'ఇంకా లేదు. చెల్లింపు మరియు రీఫండ్ నిబంధనలు ఖరారైన తర్వాత ఆన్‌లైన్ చెల్లింపులు చేర్చబడతాయి.',
  },
];

export const SupportPage: React.FC = () => {
  const { lang, setLang } = useLang();
  const isTe = lang === 'te';
  const { user, updateProfile } = useAuth();
  const {
    events,
    quotations,
    tickets,
    reviews,
    getVendorById,
    createSupportTicket,
    submitVendorReview,
  } = useData();

  // Profile form state
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [customerSegment, setCustomerSegment] = useState<CustomerSegment>(
    user?.customerSegment || 'individual'
  );
  const [organisationName, setOrganisationName] = useState(user?.organisationName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [prefLang, setPrefLang] = useState<Language>(user?.preferredLanguage || lang);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Complaint / Ticket form state
  const [category, setCategory] = useState<TicketCategory>('quotation');
  const [eventId, setEventId] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [ticketMsg, setTicketMsg] = useState<string | null>(null);
  const [savingTicket, setSavingTicket] = useState(false);

  // Completed events eligible for vendor rating
  const completedBookings = useMemo(
    () =>
      events
        .filter((e) => e.status === 'completed' && e.acceptedQuotationId)
        .map((e) => {
          const q = quotations.find((item) => item.id === e.acceptedQuotationId);
          const v = q ? getVendorById(q.vendorId) : undefined;
          const existingRev = reviews.find(
            (r) => r.eventId === e.id && r.vendorId === v?.id
          );
          return { event: e, vendor: v, existingRev };
        })
        .filter((x) => Boolean(x.vendor)),
    [events, getVendorById, quotations, reviews]
  );

  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setSavingProfile(true);
    setProfileMsg(null);
    const res = await updateProfile({
      fullName: fullName.trim(),
      customerSegment,
      organisationName: organisationName.trim() || undefined,
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      preferredLanguage: prefLang,
    });
    setSavingProfile(false);
    if (!res.error) {
      setLang(prefLang);
      setProfileMsg(isTe ? 'ప్రొఫైల్ సేవ్ చేయబడింది.' : 'Profile updated successfully.');
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    setSavingTicket(true);
    setTicketMsg(null);
    await createSupportTicket(
      category,
      subject.trim(),
      description.trim(),
      eventId || undefined
    );
    setSubject('');
    setDescription('');
    setSavingTicket(false);
    setTicketMsg(
      isTe
        ? 'మీ ఫిర్యాదు / అభ్యర్థన నమోదైంది. ట్రాకింగ్ జాబితాలో స్థితిని చూడవచ్చు.'
        : 'Complaint / support ticket submitted. Track status below.'
    );
  };

  const handleSaveReview = async (evId: string, vendorId: string) => {
    const score = ratings[evId] || 5;
    await submitVendorReview(evId, vendorId, score, comments[evId]?.trim() || undefined);
    setReviewMsg(isTe ? 'మీ వెండర్ రేటింగ్ సేవ్ చేయబడింది. ధన్యవాదాలు!' : 'Thank you! Your vendor rating was saved.');
  };

  return (
    <div className="space-y-10">
      <header>
        <BrandLogo variant="watermark" className="mb-2" />
        <h1 className="font-heading text-2xl sm:text-3xl font-bold text-ink">
          {isTe ? 'ప్రొఫైల్ & సహాయం' : 'Profile & Support'}
        </h1>
        <p className="mt-1 text-sm sm:text-base text-ink-muted">
          {isTe
            ? 'మీ ప్రొఫైల్ సవరించండి, ఫిర్యాదులు నమోదు చేయండి, వెండర్లకు రేటింగ్ ఇవ్వండి మరియు సహాయం పొందండి.'
            : 'Manage your profile, raise and track complaints, rate vendors after your event, and browse FAQs.'}
        </p>
      </header>
      <div className="toran-divider -mt-7 w-28" aria-hidden="true" />

      <div className="grid lg:grid-cols-12 gap-10 items-start">
        {/* Edit Profile */}
        <section className="lg:col-span-5 border-y border-hairline py-5 space-y-4">
          <h2 className="font-heading text-lg font-semibold text-ink flex items-center gap-2">
            <User className="w-5 h-5 text-kumkum" aria-hidden="true" />
            <span>{isTe ? 'ప్రొఫైల్ వివరాలు' : 'Edit profile'}</span>
          </h2>

          {profileMsg && (
            <p role="status" className="text-xs font-semibold text-mango bg-mango-soft px-3 py-2 rounded flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {profileMsg}
            </p>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold text-ink mb-1">
                {isTe ? 'పూర్తి పేరు' : 'Full name'}
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="prof-segment" className="block text-xs font-semibold text-ink mb-1">
                {isTe ? 'కస్టమర్ రకం' : 'Customer type'}
              </label>
              <select
                id="prof-segment"
                value={customerSegment}
                onChange={(e) => setCustomerSegment(e.target.value as CustomerSegment)}
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
              >
                <option value="individual">{isTe ? 'వ్యక్తిగత / కుటుంబం' : 'Individual / Family'}</option>
                <option value="corporate">{isTe ? 'కార్పొరేట్ / వ్యాపారం' : 'Corporate / Business'}</option>
                <option value="institution">{isTe ? 'విద్యా / ఆసుపత్రి / సంస్థ' : 'College / Hospital / Institution'}</option>
                <option value="association">{isTe ? 'అసోసియేషన్ / నిర్వాహకులు' : 'Association / Event Organiser'}</option>
              </select>
            </div>
            {customerSegment !== 'individual' && (
              <div>
                <label htmlFor="prof-org" className="block text-xs font-semibold text-ink mb-1">
                  {isTe ? 'సంస్థ పేరు' : 'Organisation name'}
                </label>
                <input
                  id="prof-org"
                  type="text"
                  value={organisationName}
                  onChange={(e) => setOrganisationName(e.target.value)}
                  className="w-full rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
                />
              </div>
            )}
            <div>
              <label htmlFor="prof-phone" className="block text-xs font-semibold text-ink mb-1">
                {isTe ? 'మొబైల్ నంబర్' : 'Phone number'}
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="prof-email" className="block text-xs font-semibold text-ink mb-1">
                {isTe ? 'ఇమెయిల్' : 'Email'}
              </label>
              <input
                id="prof-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label htmlFor="prof-lang" className="block text-xs font-semibold text-ink mb-1">
                {isTe ? 'భాష ప్రాధాన్యత' : 'Preferred language'}
              </label>
              <select
                id="prof-lang"
                value={prefLang}
                onChange={(e) => setPrefLang(e.target.value as Language)}
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
              >
                <option value="en">English</option>
                <option value="te">తెలుగు (Telugu)</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-md toran-btn-primary px-5 py-2 text-sm font-heading font-bold cursor-pointer"
            >
              {savingProfile ? (isTe ? 'సేవ్ అవుతోంది…' : 'Saving…') : isTe ? 'ప్రొఫైల్ సేవ్ చేయి' : 'Save profile'}
            </button>
          </form>
          {user?.consentAcceptedAt && (
            <p className="pt-3 border-t border-hairline text-[11px] text-ink-subtle leading-relaxed">
              {isTe
                ? `గోప్యతా విధానం & నిబంధనలు అంగీకరించిన తేదీ: ${formatDate(user.consentAcceptedAt, lang)}.`
                : `Terms & Privacy consent recorded on ${formatDate(user.consentAcceptedAt, lang)}.`}
            </p>
          )}
        </section>

        {/* Raise & Track Complaints */}
        <section className="lg:col-span-7 space-y-5">
          <form onSubmit={handleCreateTicket} className="border-y border-hairline py-5 space-y-3.5">
            <h2 className="font-heading text-lg font-semibold text-ink flex items-center gap-2">
              <MessageSquarePlus className="w-5 h-5 text-kumkum" aria-hidden="true" />
              <span>{isTe ? 'ఫిర్యాదు / సహాయ అభ్యర్థన' : 'Raise a complaint or request'}</span>
            </h2>

            {ticketMsg && (
              <p role="status" className="text-xs font-semibold text-mango bg-mango-soft px-3 py-2 rounded flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {ticketMsg}
              </p>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="tkt-cat" className="block text-xs font-semibold text-ink mb-1">
                  {isTe ? 'వర్గం' : 'Category'}
                </label>
                <select
                  id="tkt-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TicketCategory)}
                  className="w-full rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
                >
                  <option value="quotation">{isTe ? 'కొటేషన్' : 'Quotation'}</option>
                  <option value="booking">{isTe ? 'బుకింగ్' : 'Booking'}</option>
                  <option value="permission">{isTe ? 'అనుమతులు' : 'Permissions'}</option>
                  <option value="vendor_issue">{isTe ? 'వెండర్ సమస్య' : 'Vendor issue'}</option>
                  <option value="payment">{isTe ? 'చెల్లింపు / రీఫండ్' : 'Payment / Refund'}</option>
                  <option value="other">{isTe ? 'ఇతరములు' : 'Other'}</option>
                </select>
              </div>
              <div>
                <label htmlFor="tkt-event" className="block text-xs font-semibold text-ink mb-1">
                  {isTe ? 'సంబంధిత ఈవెంట్ (ఐచ్ఛికం)' : 'Related event (optional)'}
                </label>
                <select
                  id="tkt-event"
                  value={eventId}
                  onChange={(e) => setEventId(e.target.value)}
                  className="w-full rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
                >
                  <option value="">{isTe ? 'ఏదీ కాదు' : 'None'}</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="tkt-subj" className="block text-xs font-semibold text-ink mb-1">
                {isTe ? 'విషయం' : 'Subject'} *
              </label>
              <input
                id="tkt-subj"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={isTe ? 'సమస్యను సంక్షిప్తంగా రాయండి' : 'Brief summary of your issue'}
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
              />
            </div>

            <div>
              <label htmlFor="tkt-desc" className="block text-xs font-semibold text-ink mb-1">
                {isTe ? 'పూర్తి వివరాలు' : 'Details'} *
              </label>
              <textarea
                id="tkt-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
              />
            </div>

            <button
              type="submit"
              disabled={savingTicket}
              className="inline-flex items-center gap-2 rounded-md toran-btn-primary px-5 py-2 text-sm font-heading font-bold cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{isTe ? 'ఫిర్యాదు పంపండి' : 'Submit ticket'}</span>
            </button>
          </form>

          <div>
            <h3 className="font-heading text-base font-semibold text-ink mb-2">
              {isTe ? 'మీ అభ్యర్థనల స్థితి' : 'Your tracked complaints'} ({tickets.length})
            </h3>
            {tickets.length === 0 ? (
              <p className="text-xs text-ink-subtle py-2">
                {isTe ? 'ఇంకా ఫిర్యాదులు లేవు.' : 'No complaints raised.'}
              </p>
            ) : (
              <ul className="divide-y divide-hairline border-y border-hairline">
                {tickets.map((tk) => (
                  <li key={tk.id} className="py-3.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] text-ink-subtle mr-2">
                          {tk.ticketCode}
                        </span>
                        <span className="font-heading text-sm font-semibold text-ink">
                          {tk.subject}
                        </span>
                      </div>
                      <TicketStatusBadge status={tk.status} />
                    </div>
                    <p className="text-xs text-ink-muted">{tk.description}</p>
                    {tk.staffResponse && (
                      <p className="text-xs bg-mango-soft/60 border-l-2 border-mango px-2.5 py-1.5 text-ink">
                        <strong>{isTe ? 'సిబ్బంది సమాధానం:' : 'Staff response:'}</strong>{' '}
                        {tk.staffResponse}
                      </p>
                    )}
                    <p className="text-[11px] text-ink-subtle">{formatDate(tk.createdAt, lang)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Rate Vendors after completed events */}
      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold text-ink flex items-center gap-2">
          <Star className="w-5 h-5 text-marigold" aria-hidden="true" />
          <span>{isTe ? 'ఈవెంట్ తర్వాత వెండర్ రేటింగ్' : 'Rate vendors after the event'}</span>
        </h2>
        {reviewMsg && (
          <p role="status" className="text-xs font-semibold text-mango bg-mango-soft px-3 py-2 rounded">
            {reviewMsg}
          </p>
        )}
        {completedBookings.length === 0 ? (
          <p className="text-sm text-ink-muted border-y border-hairline py-4">
            {isTe
              ? 'ఈవెంట్ పూర్తయిన తర్వాత ఇక్కడ వెండర్లకు రేటింగ్ ఇవ్వవచ్చు.'
              : 'Vendor ratings become available once an event is marked Completed.'}
          </p>
        ) : (
          <ul className="divide-y divide-hairline border-y border-hairline">
            {completedBookings.map(({ event, vendor, existingRev }) => {
              if (!vendor) return null;
              const currentScore = ratings[event.id] ?? existingRev?.rating ?? 5;
              return (
                <li key={event.id} className="py-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-heading text-base font-bold text-ink">
                        {isTe ? vendor.businessNameTe : vendor.businessName}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {event.title} · {formatDate(event.eventDate, lang)}
                      </p>
                    </div>
                    {existingRev && (
                      <span className="text-xs font-semibold text-mango bg-mango-soft px-2.5 py-0.5 rounded-full">
                        {isTe ? 'రేటింగ్ నమోదైంది' : 'Rated'} {existingRev.rating}/5
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        aria-label={`${star} star`}
                        onClick={() => setRatings((prev) => ({ ...prev, [event.id]: star }))}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-6 h-6 transition-colors ${
                            star <= currentScore
                              ? 'fill-turmeric text-marigold-deep'
                              : 'text-hairline-strong'
                          }`}
                        />
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={comments[event.id] ?? existingRev?.comment ?? ''}
                      onChange={(e) =>
                        setComments((prev) => ({ ...prev, [event.id]: e.target.value }))
                      }
                      placeholder={
                        isTe ? 'మీ అనుభవాన్ని రాయండి (ఐచ్ఛికం)' : 'Share a short review (optional)'
                      }
                      className="flex-1 rounded-md border border-hairline-strong bg-canvas px-3 py-2 text-sm text-ink"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveReview(event.id, vendor.id)}
                      className="rounded-md toran-btn-primary px-4 py-2 text-sm font-heading font-bold cursor-pointer shrink-0"
                    >
                      {existingRev
                        ? isTe
                          ? 'రేటింగ్ అప్‌డేట్'
                          : 'Update rating'
                        : isTe
                          ? 'రేటింగ్ సేవ్'
                          : 'Submit rating'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Help & FAQ */}
      <section className="space-y-3">
        <h2 className="font-heading text-lg font-semibold text-ink flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-mango" aria-hidden="true" />
          <span>{isTe ? 'సహాయం & తరచుగా అడిగే ప్రశ్నలు (FAQ)' : 'Help & FAQ'}</span>
        </h2>
        <div className="divide-y divide-hairline border-y border-hairline">
          {FAQ_ITEMS.map((item, idx) => {
            const expanded = openFaq === idx;
            return (
              <div key={item.qEn}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenFaq(expanded ? null : idx)}
                  className="w-full py-3.5 flex items-center justify-between gap-3 text-left font-heading text-sm sm:text-base font-semibold text-ink cursor-pointer"
                >
                  <span>{isTe ? item.qTe : item.qEn}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-ink-muted transition-transform ${
                      expanded ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {expanded && (
                  <p className="pb-4 text-sm text-ink-muted leading-relaxed">
                    {isTe ? item.aTe : item.aEn}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
