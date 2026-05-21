"use client";

import { useEffect, useState } from "react";
import AdminNav from "../../../components/AdminNav";
import PageIntro from "../../../components/PageIntro";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import Select from "../../../components/ui/Select";
import Badge from "../../../components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/Card";
import { Table, TBody, TD, TH, THead, TR } from "../../../components/ui/Table";
import { apiRequestAuth } from "../../../services/api";
import { useAuthGuard } from "../../../services/useAuthGuard";

export default function AdminNotifications() {
  useAuthGuard("admin");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiTone, setAiTone] = useState("professional");
  const [aiLanguage, setAiLanguage] = useState("english");
  const [aiLoading, setAiLoading] = useState(false);
  const [translateLanguage, setTranslateLanguage] = useState("hindi");
  const [translateLoading, setTranslateLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [list, setList] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [residents, setResidents] = useState([]);
  const [audienceType, setAudienceType] = useState("all");
  const [selectedResidents, setSelectedResidents] = useState([]);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [query, setQuery] = useState("");
  const [historyAudienceFilter, setHistoryAudienceFilter] = useState("all");
  const [sortBy, setSortBy] = useState("created_at");
  const [page, setPage] = useState(1);

  async function load() {
    try {
      const params = new URLSearchParams({
        paginated: "true",
        page: String(page),
        pageSize: "8",
        q: query,
        sortBy,
        sortDir: sortBy === "created_at" ? "desc" : "asc",
        audienceType: historyAudienceFilter
      });
      const [notifications, residentList] = await Promise.all([
        apiRequestAuth(`/api/admin/notifications?${params.toString()}`),
        apiRequestAuth("/api/admin/users?role=resident")
      ]);
      setList(notifications.items || []);
      setPagination(notifications.pagination || { page, pageSize: 8, total: notifications.items?.length || 0, totalPages: 1 });
      setResidents(residentList);
    } catch (err) {
      if (err.status === 401 || err.status === 403) return;
      setError("Failed to load notifications");
    }
  }

  useEffect(() => {
    load();
  }, [page, query, historyAudienceFilter, sortBy]);

  async function onGenerateDraft() {
    setError("");
    setInfo("");
    setAiLoading(true);

    try {
      const res = await apiRequestAuth("/api/admin/notifications/generate", {
        method: "POST",
        body: JSON.stringify({
          prompt: aiPrompt,
          tone: aiTone,
          language: aiLanguage,
          audience_type: audienceType,
          recipient_user_ids: audienceType === "selected" ? selectedResidents : []
        })
      });

      setTitle(res.draft.title);
      setMessage(res.draft.message);
      setInfo(`AI draft ready using ${res.draft.model}. Review it before sending.`);
    } catch (err) {
      setError(err.message || "Failed to generate AI draft");
    } finally {
      setAiLoading(false);
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    try {
      const res = await apiRequestAuth("/api/admin/notifications", {
        method: "POST",
        body: JSON.stringify({
          title,
          message,
          audience_type: audienceType,
          recipient_user_ids: audienceType === "selected" ? selectedResidents : []
        })
      });
      setTitle("");
      setMessage("");
      setAudienceType("all");
      setSelectedResidents([]);
      if (res.push || res.email) {
        const pushText = res.push
          ? `Push ${res.push.success} success, ${res.push.failure} failed${res.push.skipped ? " (skipped)" : ""}`
          : "Push unavailable";
        const emailText = res.email
          ? `Email ${res.email.success} success, ${res.email.failure} failed${res.email.skipped ? " (skipped)" : ""}`
          : "Email unavailable";
        setInfo(`${pushText}. ${emailText}.`);
      }
      await load();
    } catch (err) {
      setError(err.message || "Failed to send notification");
    }
  }

  async function onTranslateDraft() {
    setError("");
    setInfo("");
    setTranslateLoading(true);
    try {
      const res = await apiRequestAuth("/api/admin/notifications/translate", {
        method: "POST",
        body: JSON.stringify({
          title,
          message,
          target_language: translateLanguage
        })
      });
      setTitle(res.translation.title);
      setMessage(res.translation.message);
      setInfo(`Translated notice ready in ${translateLanguage}.`);
    } catch (err) {
      setError(err.message || "Failed to translate notice");
    } finally {
      setTranslateLoading(false);
    }
  }

  function toggleResident(id) {
    setSelectedResidents((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <AdminNav />
      <PageIntro
        eyebrow="Resident Outreach"
        title="Send announcements to everyone or a hand-picked audience."
        description="Compose a message once, choose whether it goes to all residents or selected users, and review the recent delivery history below."
        badge={`${pagination.total} notifications`}
      />

      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <Card className="glass-panel border-white/50 bg-white/80">
          <CardContent className="py-5">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Residents</div>
            <div className="mt-2 text-2xl font-semibold text-slate-950">{residents.length}</div>
          </CardContent>
        </Card>
        <Card className="glass-panel border-white/50 bg-white/80">
          <CardContent className="py-5">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Audience Mode</div>
            <div className="mt-2 text-2xl font-semibold text-slate-950">{audienceType === "all" ? "All" : "Selected"}</div>
          </CardContent>
        </Card>
        <Card className="glass-panel border-white/50 bg-white/80">
          <CardContent className="py-5">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Chosen Users</div>
            <div className="mt-2 text-2xl font-semibold text-slate-950">{selectedResidents.length}</div>
          </CardContent>
        </Card>
      </section>

      <Card className="mt-6 glass-panel border-white/50 bg-white/80">
        <CardHeader className="border-white/50">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>AI Draft Assistant</CardTitle>
              <p className="mt-1 text-sm text-slate-500">
                Turn a rough note into a polished resident announcement, then edit before sending.
              </p>
            </div>
            <Badge variant="info">Admin only</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <textarea
              className="min-h-28 w-full rounded-xl border border-slate-300/90 bg-white/95 px-3.5 py-3 text-sm outline-none transition duration-200 placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              placeholder="Example: Water tank cleaning on Saturday at 10 AM. Ask residents to store water in advance."
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
            />
            <div className="grid gap-3 md:grid-cols-2">
              <Select value={aiTone} onChange={(e) => setAiTone(e.target.value)}>
                <option value="professional">Professional tone</option>
                <option value="friendly">Friendly tone</option>
                <option value="urgent">Urgent tone</option>
              </Select>
              <Select value={aiLanguage} onChange={(e) => setAiLanguage(e.target.value)}>
                <option value="english">English</option>
                <option value="hindi">Hindi</option>
                <option value="hinglish">Hinglish</option>
              </Select>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={onGenerateDraft} disabled={aiLoading || !aiPrompt.trim()}>
                {aiLoading ? "Generating..." : "Generate AI Draft"}
              </Button>
              <p className="text-sm text-slate-500">
                Audience context follows the current selection below.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6 glass-panel border-white/50 bg-white/80">
        <CardHeader className="border-white/50">
          <CardTitle>Compose Notification</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <Input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <textarea
              className="min-h-32 w-full rounded-xl border border-slate-300/90 bg-white/95 px-3.5 py-3 text-sm outline-none transition duration-200 placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
              placeholder="Message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <div className="space-y-2 text-sm">
              <label className="block font-medium">Send To</label>
              <Select value={audienceType} onChange={(e) => setAudienceType(e.target.value)}>
                <option value="all">All Residents</option>
                <option value="selected">Selected Residents</option>
              </Select>
            </div>
            {audienceType === "selected" ? (
              <div className="max-h-56 overflow-auto rounded-[1.2rem] border border-slate-200 bg-white/80 p-3 text-sm space-y-2">
                {residents.map((resident) => (
                  <label key={resident.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={selectedResidents.includes(resident.id)}
                      onChange={() => toggleResident(resident.id)}
                    />
                    <span>{resident.name} ({resident.email})</span>
                  </label>
                ))}
                {residents.length === 0 ? <p className="text-neutral-500">No residents found</p> : null}
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit">Send Notification</Button>
              <Select
                className="w-full sm:w-44"
                value={translateLanguage}
                onChange={(e) => setTranslateLanguage(e.target.value)}
              >
                <option value="hindi">Translate to Hindi</option>
                <option value="hinglish">Translate to Hinglish</option>
                <option value="english">Translate to English</option>
              </Select>
              <Button
                type="button"
                variant="outline"
                disabled={translateLoading || !title.trim() || !message.trim()}
                onClick={onTranslateDraft}
              >
                {translateLoading ? "Translating..." : "Translate Notice"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {error ? <p className="text-red-600 text-sm mt-2">{error}</p> : null}
      {info ? <p className="text-emerald-700 text-sm mt-2">{info}</p> : null}

      <Card className="mt-6 glass-panel border-white/50 bg-white/80">
        <CardHeader className="border-white/50">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>Recent Notifications</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Latest titles, audience scope, and creation dates.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input
                className="w-full sm:w-72"
                placeholder="Search title or message"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
              />
              <Select className="w-full sm:w-44" value={historyAudienceFilter} onChange={(e) => {
                setHistoryAudienceFilter(e.target.value);
                setPage(1);
              }}>
                <option value="all">All Audience</option>
                <option value="all_residents">All Residents</option>
                <option value="selected">Selected Only</option>
              </Select>
              <Select className="w-full sm:w-44" value={sortBy} onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}>
                <option value="created_at">Newest First</option>
                <option value="title">Title</option>
                <option value="audience_type">Audience</option>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
            <tr>
              <TH>Title</TH>
              <TH>Message</TH>
              <TH>Audience</TH>
              <TH>Created</TH>
            </tr>
            </THead>
            <TBody>
            {list.map((n) => (
              <TR key={n.id}>
                <TD className="font-semibold text-slate-950">{n.title}</TD>
                <TD>{n.message}</TD>
                <TD>
                  {n.audience_type === "selected" ? <Badge variant="warning">{`Selected (${n.recipients_count || 0})`}</Badge> : <Badge variant="info">All Residents</Badge>}
                </TD>
                <TD>{String(n.created_at).slice(0, 10)}</TD>
              </TR>
            ))}
            {list.length === 0 ? (
              <TR><TD className="py-10 text-center text-slate-500" colSpan={4}>No notifications sent yet.</TD></TR>
            ) : null}
            </TBody>
          </Table>
          <div className="flex items-center justify-between gap-3 px-6 py-4 text-sm text-slate-500">
            <div>
              Showing {pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1}-
              {Math.min(pagination.page * pagination.pageSize, pagination.total)} of {pagination.total}
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={pagination.page <= 1} onClick={() => setPage((current) => current - 1)}>Prev</Button>
              <Button size="sm" variant="outline" disabled={pagination.page >= pagination.totalPages} onClick={() => setPage((current) => current + 1)}>Next</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
