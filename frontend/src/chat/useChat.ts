// The conversation: its messages, and sending one question through the streaming API.
import { useRef, useState } from "react";
import { streamChat } from "../api";
import type { Audience, ChatMessage, Segment, StreamEvent } from "../types";

const newId = () => crypto.randomUUID();

/** The segments with one changed, adding it first if this is its first event. */
function withSegment(segments: Segment[], index: number, change: (segment: Segment) => Segment): Segment[] {
  if (!segments.some((segment) => segment.index === index))
    return [...segments, change({ index, text: "", citations: [] })];
  return segments.map((segment) => (segment.index === index ? change(segment) : segment));
}

/** The assistant message after one server-sent event. Pure, so React may call it twice. */
function applyEvent(message: ChatMessage, event: StreamEvent): ChatMessage {
  switch (event.event) {
    case "status":
      return { ...message, stage: event.data.stage };
    case "triage":
      return { ...message, triage: event.data };
    case "case":
      return { ...message, cases: [...message.cases.filter((c) => c.id !== event.data.id), event.data] };
    case "sources":
      return {
        ...message,
        sources: event.data.sources,
        retriever: event.data.retriever,
        retrievalMs: event.data.timing_ms,
      };
    case "block":
      return { ...message, segments: withSegment(message.segments, event.data.index, (segment) => segment) };
    case "text":
      return {
        ...message,
        text: message.text + event.data.text,
        segments: withSegment(message.segments, event.data.index, (segment) => ({
          ...segment,
          text: segment.text + event.data.text,
        })),
      };
    case "citation":
      return {
        ...message,
        segments: withSegment(message.segments, event.data.index, (segment) => ({
          ...segment,
          citations: [...segment.citations, event.data],
        })),
      };
    case "error":
      return { ...message, error: event.data.message };
    case "done":
      return { ...message, stage: "done", done: event.data };
  }
}

function emptyMessage(role: ChatMessage["role"], text: string): ChatMessage {
  return { id: newId(), role, text, segments: [], stage: role === "user" ? "done" : "triage", cases: [], sources: [] };
}

export function useChat(audience: Audience, onTurnFinished: () => void) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const conversation = useRef(newId());

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || busy) return;
    const history = messages
      .filter((message) => !message.error && message.text.trim())
      .map((message) => ({ role: message.role, content: message.text }));
    const reply = emptyMessage("assistant", "");
    setMessages((earlier) => [...earlier, emptyMessage("user", question), reply]);
    setBusy(true);
    const change = (update: (message: ChatMessage) => ChatMessage) =>
      setMessages((all) => all.map((message) => (message.id === reply.id ? update(message) : message)));
    try {
      const request = { message: question, history, audience, conversation_id: conversation.current };
      await streamChat(request, (event) => change((message) => applyEvent(message, event)));
    } catch (error) {
      change((message) => ({ ...message, error: `Could not reach the MedInfo API. ${(error as Error).message}` }));
    } finally {
      change((message) => ({ ...message, stage: "done" }));
      setBusy(false);
      onTurnFinished();
    }
  };

  const startOver = () => {
    conversation.current = newId();
    setMessages([]);
  };

  return { messages, busy, send, startOver };
}
