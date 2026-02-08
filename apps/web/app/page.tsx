"use client";

import React from "react";
import type { CadencePayload, WorkflowState } from "@repo/contracts";
import { assertIsCadencePayload } from "@repo/contracts";

type EnrollmentResponse = { id: string };

type EnrollmentStatusResponse = {
  id: string;
  cadenceId: string;
  contactEmail: string;
  createdAt: string;
  workflowState: WorkflowState | null;
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

const DEFAULT_CADENCE: CadencePayload = {
  id: "cad_123",
  name: "Welcome Flow",
  steps: [
    { id: "1", type: "SEND_EMAIL", subject: "Welcome", body: "Hello there" },
    { id: "2", type: "WAIT", seconds: 10 },
    { id: "3", type: "SEND_EMAIL", subject: "Follow up", body: "Checking in" },
  ],
};

const pretty = (value: unknown) => JSON.stringify(value, null, 2);

class ApiError extends Error {
  status: number;
  body: string;

  constructor(status: number, message: string, body: string) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

const requestJson = async <T,>(
  path: string,
  init?: RequestInit,
): Promise<T> => {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new ApiError(res.status, `${res.status} ${res.statusText}`, text);
  }

  return (await res.json()) as T;
};

const parseCadenceJson = (jsonText: string): CadencePayload => {
  const parsed = JSON.parse(jsonText) as unknown;
  assertIsCadencePayload(parsed);
  return parsed;
};

export default function Page() {
  const [cadenceJson, setCadenceJson] = React.useState(pretty(DEFAULT_CADENCE));
  const [cadenceId, setCadenceId] = React.useState(DEFAULT_CADENCE.id);

  const [contactEmail, setContactEmail] = React.useState("user@example.com");
  const [enrollmentId, setEnrollmentId] = React.useState("");

  const [status, setStatus] = React.useState<EnrollmentStatusResponse | null>(
    null,
  );
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState("");
  const [autoPoll, setAutoPoll] = React.useState(true);

  const parsedCadence = React.useMemo(() => {
    try {
      return parseCadenceJson(cadenceJson);
    } catch {
      return null;
    }
  }, [cadenceJson]);

  const setErrorMsg = (e: unknown, fallback: string) => {
    if (e instanceof ApiError)
      return setMsg(`${e.message}${e.body ? `: ${e.body}` : ""}`);
    if (e instanceof Error) return setMsg(e.message || fallback);
    return setMsg(fallback);
  };

  const loadCadence = async () => {
    setBusy(true);
    setMsg("");
    try {
      const cadence = await requestJson<CadencePayload>(
        `/cadences/${encodeURIComponent(cadenceId)}`,
      );
      setCadenceJson(pretty(cadence));
      setMsg("Loaded cadence.");
    } catch (e) {
      setErrorMsg(e, "Failed to load cadence");
    } finally {
      setBusy(false);
    }
  };

  const saveCadence = async () => {
    setBusy(true);
    setMsg("");
    try {
      const cadence = parseCadenceJson(cadenceJson);
      const body = JSON.stringify(cadence);

      try {
        await requestJson<CadencePayload>(
          `/cadences/${encodeURIComponent(cadence.id)}`,
          {
            method: "PUT",
            body,
          },
        );
        setMsg("Updated cadence.");
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) {
          await requestJson<CadencePayload>(`/cadences`, {
            method: "POST",
            body,
          });
          setMsg("Created cadence.");
        } else {
          throw e;
        }
      }

      setCadenceId(cadence.id);
    } catch (e) {
      setErrorMsg(e, "Failed to save cadence");
    } finally {
      setBusy(false);
    }
  };

  const enroll = async () => {
    setBusy(true);
    setMsg("");
    setStatus(null);

    try {
      const cadence = parseCadenceJson(cadenceJson);

      const resp = await requestJson<EnrollmentResponse>(`/enrollments`, {
        method: "POST",
        body: JSON.stringify({ cadenceId: cadence.id, contactEmail }),
      });

      setEnrollmentId(resp.id);
      setMsg(`Enrolled. enrollmentId=${resp.id}`);
    } catch (e) {
      setErrorMsg(e, "Failed to enroll");
    } finally {
      setBusy(false);
    }
  };

  const refreshEnrollment = React.useCallback(async () => {
    if (!enrollmentId) return;

    try {
      const resp = await requestJson<EnrollmentStatusResponse>(
        `/enrollments/${encodeURIComponent(enrollmentId)}`,
      );
      setStatus(resp);
    } catch (e) {
      setErrorMsg(e, "Failed to refresh enrollment");
    }
  }, [enrollmentId]);

  const updateInFlight = async () => {
    setBusy(true);
    setMsg("");
    try {
      if (!enrollmentId) throw new Error("No enrollmentId yet. Enroll first.");
      const cadence = parseCadenceJson(cadenceJson);

      const resp = await requestJson<EnrollmentStatusResponse>(
        `/enrollments/${encodeURIComponent(enrollmentId)}/update-cadence`,
        { method: "POST", body: JSON.stringify({ steps: cadence.steps }) },
      );

      setStatus(resp);
      setMsg("Sent update to running workflow.");
    } catch (e) {
      setErrorMsg(e, "Failed to update workflow");
    } finally {
      setBusy(false);
    }
  };

  React.useEffect(() => {
    if (!enrollmentId || !autoPoll) return;

    const id = window.setInterval(() => {
      refreshEnrollment();
    }, 1500);

    refreshEnrollment();

    return () => window.clearInterval(id);
  }, [enrollmentId, autoPoll, refreshEnrollment]);

  React.useEffect(() => {
    const wf = status?.workflowState;
    if (!wf) return;
    if (wf.status !== "RUNNING") setAutoPoll(false);
  }, [status]);

  const workflow = status?.workflowState ?? null;
  const steps = workflow?.steps ?? parsedCadence?.steps ?? [];

  return (
    <main style={{ maxWidth: 980, margin: "0 auto" }}>
      <h1 style={{ marginBottom: 8 }}>Email Cadence</h1>

      <div
        style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 16 }}
      >
        <section
          style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12 }}
        >
          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <label style={{ fontSize: 12, opacity: 0.8 }}>cadenceId</label>
            <input
              value={cadenceId}
              onChange={(e) => setCadenceId(e.target.value)}
              style={{
                flex: 1,
                padding: 6,
                border: "1px solid #ccc",
                borderRadius: 6,
              }}
            />
            <button
              disabled={busy}
              onClick={loadCadence}
              style={{ padding: "6px 10px" }}
            >
              Load
            </button>
            <button
              disabled={busy}
              onClick={saveCadence}
              style={{ padding: "6px 10px" }}
            >
              Save
            </button>
          </div>

          <textarea
            value={cadenceJson}
            onChange={(e) => setCadenceJson(e.target.value)}
            spellCheck={false}
            style={{
              width: "100%",
              height: 340,
              fontFamily:
                "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
              fontSize: 12,
              padding: 10,
              border: "1px solid #ccc",
              borderRadius: 8,
            }}
          />

          {!parsedCadence ? (
            <p style={{ color: "#b00020", marginBottom: 0 }}>JSON invalid.</p>
          ) : (
            <p style={{ opacity: 0.7, marginBottom: 0 }}>
              Parsed OK: {parsedCadence.steps.length} steps
            </p>
          )}
        </section>

        <section
          style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12 }}
        >
          <div style={{ display: "grid", gap: 8 }}>
            <label style={{ fontSize: 12, opacity: 0.8 }}>contactEmail</label>
            <input
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              style={{ padding: 6, border: "1px solid #ccc", borderRadius: 6 }}
            />

            <button
              disabled={busy || !parsedCadence}
              onClick={enroll}
              style={{ padding: "8px 10px" }}
            >
              Start workflow
            </button>

            <label style={{ fontSize: 12, opacity: 0.8 }}>enrollmentId</label>
            <input
              value={enrollmentId}
              onChange={(e) => setEnrollmentId(e.target.value)}
              placeholder="enr_xxx"
              style={{ padding: 6, border: "1px solid #ccc", borderRadius: 6 }}
            />

            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button
                disabled={!enrollmentId}
                onClick={refreshEnrollment}
                style={{ padding: "6px 10px" }}
              >
                Refresh
              </button>
              <button
                disabled={busy || !enrollmentId || !parsedCadence}
                onClick={updateInFlight}
                style={{ padding: "6px 10px" }}
              >
                Update steps
              </button>
            </div>

            <label
              style={{
                display: "flex",
                gap: 8,
                alignItems: "center",
                fontSize: 12,
                opacity: 0.85,
              }}
            >
              <input
                type="checkbox"
                checked={autoPoll}
                onChange={(e) => setAutoPoll(e.target.checked)}
              />
              Auto poll
            </label>

            <div
              style={{
                marginTop: 8,
                padding: 10,
                border: "1px dashed #ccc",
                borderRadius: 8,
              }}
            >
              <div style={{ fontSize: 12, opacity: 0.8 }}>workflowState</div>
              {!workflow ? (
                <div style={{ opacity: 0.7 }}>No data yet.</div>
              ) : (
                <div
                  style={{
                    fontFamily: "ui-monospace, monospace",
                    fontSize: 12,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {pretty({
                    status: workflow.status,
                    currentStepIndex: workflow.currentStepIndex,
                    stepsVersion: workflow.stepsVersion,
                    lastError: workflow.lastError,
                  })}
                </div>
              )}
            </div>

            {workflow ? (
              <ol style={{ margin: 0, paddingLeft: 18 }}>
                {steps.map((s, i) => {
                  const isNext =
                    i === workflow.currentStepIndex &&
                    workflow.status === "RUNNING";
                  const isDone =
                    i < workflow.currentStepIndex ||
                    workflow.status === "COMPLETED";
                  return (
                    <li key={s.id} style={{ marginBottom: 6 }}>
                      <span
                        style={{
                          fontFamily: "ui-monospace, monospace",
                          fontSize: 12,
                          opacity: isDone ? 0.55 : 1,
                        }}
                      >
                        {isNext ? "→ " : ""}
                        {i}. {s.type} (id={s.id})
                        {s.type === "WAIT"
                          ? ` — ${s.seconds}s`
                          : ` — "${s.subject}"`}
                      </span>
                    </li>
                  );
                })}
              </ol>
            ) : null}
          </div>
        </section>
      </div>

      <div style={{ marginTop: 12, minHeight: 20, opacity: 0.9 }}>
        {msg ? <span>{msg}</span> : <span style={{ opacity: 0.5 }}>—</span>}
      </div>
    </main>
  );
}
