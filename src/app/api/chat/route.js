import { NextResponse } from "next/server";
import { buildSystemPrompt } from "@/lib/chat/systemPrompt";
import { isRateLimited } from "@/lib/chat/rateLimiter";
import { guardReply } from "@/lib/chat/replyGuard";
import {
  clearFailedAttempts,
  recordFailedAttempt,
} from "@/lib/chat/quoteAttempts";
import {
  advanceQuoteFlow,
  createInitialQuoteFlowState,
  detectsCancelIntent,
  detectsQuoteIntent,
  getFieldPrompt,
  MAX_ATTEMPTS,
  parseQuoteFlow,
  RETRY_SUBMIT_FIELD,
} from "@/lib/chat/quoteFlow";

const MODEL = "openai/gpt-oss-120b";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MAX_MESSAGE_LENGTH = 500;
const MAX_MESSAGES = 60; // Same cap as ChatWidget.jsx.
// The widget trims history at 7,000 characters but always keeps the last pair,
// and one bot reply can be long. This leaves room for that.
const MAX_TOTAL_CHARACTERS = 12000;
const CHAT_ROLES = ["user", "assistant"];
const DEFAULT_CATEGORY = "chatbot-general";
// Two tries at most, so the customer waits about 23 seconds in the worst case.
const GROQ_TIMEOUT_MS = 10000;
const GROQ_RETRY_DELAY_MS = 500;
const GROQ_MAX_RETRY_DELAY_MS = 3000;
const CHAT_FALLBACK_REPLY =
  "Sorry, I couldn't answer that just now. Please try again in a moment, or give us a call.";

// nginx must overwrite X-Real-IP with $remote_addr, which a client can't fake.
// The first X-Forwarded-For value is whatever the client sent. The last one is
// the only value a proxy appends, so it's the fallback.
function getClientIp(request) {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }
  const forwardedFor = request.headers.get("x-forwarded-for");
  return forwardedFor?.split(",").pop().trim() || "unknown";
}

// Only role and content reach the model, and only user/assistant roles, so a
// caller can't add a system message.
function parseMessages(messages) {
  if (
    !Array.isArray(messages) ||
    messages.length === 0 ||
    messages.length > MAX_MESSAGES
  ) {
    return null;
  }
  const isValid = messages.every(
    (m) => CHAT_ROLES.includes(m?.role) && typeof m.content === "string",
  );
  const lastMessage = messages[messages.length - 1];
  if (!isValid || lastMessage.role !== "user" || !lastMessage.content.trim()) {
    return null;
  }
  return messages.map(({ role, content }) => ({ role, content }));
}

function parseCategory(category) {
  return typeof category === "string" && /^[a-z0-9-]{1,100}$/i.test(category)
    ? category
    : DEFAULT_CATEGORY;
}

// Matches a customer asking to book, not a message that only contains a booking
// word: "schedule a visit" is a booking, "what's your cleaning schedule?" goes
// to the model, which can tell them how to book. The action must open the
// message or follow a first-person lead-in such as "I'd like to".
//
// Checked before quote intent: on the genuinely ambiguous overlap ("how much to
// book weekly cleaning"), a low-friction "Book Now" link is a safer default than
// kicking off the 5-field quote flow the customer may not have wanted. A message
// with a price word and no booking request now falls through to the quote flow.
const BOOKING_LEAD = String.raw`(?:^(?:(?:please|yes|yeah|ok|okay|hi|hello|hey|great|thanks)[\s,.!]+)*|\b(?:i|we|me|us|let['’]?s)(?:['’](?:d|m|re))?\s+(?:(?:would|want|wanna|need|like|love|to|looking|ready|am|are|please|just)\s+)*|\bhow (?:much )?to\s+)`;
const BOOKING_ACTION = String.raw`(?:(?:book|schedule|reserve)\s+(?!for\b|of\b)(?:[\w-]+\s+){0,3}?(?:cleanings?|cleans?|visits?|appointments?|walk-?throughs?|consultations?|services?|crew|team)\b|(?:book|schedule|arrange|set\s+up|make|get|need|want)\s+(?:an?\s+)?(?:[\w-]+\s+)?(?:appointment|booking|reservation|visit)s?\b|book(?:\s+(?:now|online))?[\s.!?]*$)`;
const BOOKING_INTENT_PATTERN = new RegExp(
  `^(?:booking|schedule|reserve|reservation|appointment)[\\s.!]*$|${BOOKING_LEAD}${BOOKING_ACTION}`,
  "i",
);

function detectsBookingIntent(message) {
  return BOOKING_INTENT_PATTERN.test((message || "").trim());
}

// Closes only when the whole message is a closing, so "thanks, one more
// question..." still gets answered. See 00-ARCHITECTURE.md's "Session closing"
// section. Only checked outside an active quote flow so it can't misfire on a
// field answer that happens to contain "thanks".
const CLOSING_PHRASE =
  "(?:(?:thanks|thank you|thank u|thx|ty)(?: (?:a lot|so much|very much))?(?: for (?:the|your|all your) (?:help|info))?|that['’]?s all|that is all|no more questions|nothing else|good ?bye|bye)";
const CLOSING_INTENT_PATTERN = new RegExp(
  `^(?:(?:ok|okay|great|perfect|cool|awesome|no)[\\s,.!]+)?${CLOSING_PHRASE}(?:[\\s,.!]+${CLOSING_PHRASE})*[\\s.!]*$`,
  "i",
);

function detectsClosingIntent(message) {
  return CLOSING_INTENT_PATTERN.test((message || "").trim());
}

async function submitQuote(request, collected, category) {
  const formData = new FormData();
  formData.append("fullName", collected.fullName);
  formData.append("email", collected.email);
  formData.append("phone", collected.phone);
  formData.append("facilityType", collected.facilityType);
  formData.append("zipCode", collected.zipCode);
  formData.append("category", category);

  const quoteUrl = new URL("/api/quote", request.url);
  const res = await fetch(quoteUrl, { method: "POST", body: formData });
  return res.ok;
}

// Returns { reply } on success, otherwise { retryable }. Logs only the failure
// type, never message content or Groq's response body, which can echo it.
async function requestGroqReply(chatMessages, apiKey, attempt) {
  let groqRes;
  try {
    groqRes = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: chatMessages,
        temperature: 1,
        max_completion_tokens: 2048,
        top_p: 1,
        stream: false,
      }),
      signal: AbortSignal.timeout(GROQ_TIMEOUT_MS),
    });
  } catch (error) {
    console.error(`Groq request failed: ${error.name}, attempt ${attempt}`);
    return { retryable: true };
  }

  if (!groqRes.ok) {
    console.error(`Groq API error: status ${groqRes.status}, attempt ${attempt}`);
    groqRes.body?.cancel();
    return {
      retryable: groqRes.status === 429 || groqRes.status >= 500,
      // Groq sends this in seconds on a 429. Retrying sooner just fails again.
      retryAfterMs: Number(groqRes.headers.get("retry-after")) * 1000 || 0,
    };
  }

  const data = await groqRes.json().catch(() => null);
  const choice = data?.choices?.[0];
  const reply = choice?.message?.content;
  if (!reply?.trim()) {
    console.error(
      `Groq empty reply: finish_reason ${choice?.finish_reason}, attempt ${attempt}`,
    );
    return { retryable: true };
  }

  return { reply };
}

export async function POST(request) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Chat is not configured." },
      { status: 500 },
    );
  }

  const clientIp = getClientIp(request);
  if (isRateLimited(clientIp)) {
    return NextResponse.json({
      reply: "You're sending messages a bit fast — give me a moment!",
    });
  }

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
    }

    const messages = parseMessages(body?.messages);
    if (!messages) {
      return NextResponse.json(
        { error: "messages is required" },
        { status: 400 },
      );
    }

    const lastUserMessage = messages[messages.length - 1].content;

    if (lastUserMessage.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json({
        reply:
          "That message is a bit long — could you shorten it to under 500 characters?",
      });
    }

    const totalCharacters = messages.reduce(
      (sum, m) => sum + m.content.length,
      0,
    );
    if (totalCharacters > MAX_TOTAL_CHARACTERS) {
      return NextResponse.json(
        { error: "conversation is too long" },
        { status: 400 },
      );
    }

    const parsedFlow = parseQuoteFlow(body.quoteFlow);
    if (!parsedFlow.valid) {
      return NextResponse.json({
        reply:
          "Sorry, something went wrong with that quote request. Just ask for a quote again and we'll start over.",
        quoteFlow: null,
      });
    }
    const quoteFlow = parsedFlow.state;
    const category = parseCategory(body.category);

    if (quoteFlow) {
      // First, because on a retry any other message submits the quote again.
      if (detectsCancelIntent(lastUserMessage)) {
        return NextResponse.json({
          reply:
            "No problem, I've cancelled that quote request. Is there anything else I can help with?",
          quoteFlow: null,
        });
      }

      if (quoteFlow.field === RETRY_SUBMIT_FIELD) {
        const submitted = await submitQuote(request, quoteFlow.collected, category);
        if (!submitted) {
          return NextResponse.json({
            reply:
              "Still couldn't submit your quote request. Send any message and I'll try again, or give us a call and we'll take it from there.",
            quoteFlow,
          });
        }
        return NextResponse.json({
          reply:
            "You're all set! Your quote request has been submitted and our team will be in touch shortly. Anything else I can help with?",
          quoteFlow: null,
        });
      }

      const result = advanceQuoteFlow(quoteFlow, lastUserMessage);

      if (result.status === "invalid") {
        const attempts = Math.max(
          result.attempts,
          recordFailedAttempt(clientIp, quoteFlow.field),
        );
        if (attempts >= MAX_ATTEMPTS) {
          return NextResponse.json({
            reply:
              "I wasn't able to get a valid answer for that, so I'll close this chat for now. Feel free to start over anytime, or give us a call!",
            quoteFlow: null,
            close: true,
          });
        }
        return NextResponse.json({
          reply: `That doesn't look quite right. ${result.examplePrompt}`,
          quoteFlow: {
            ...quoteFlow,
            attempts: {
              ...quoteFlow.attempts,
              [quoteFlow.field]: attempts,
            },
          },
        });
      }

      clearFailedAttempts(clientIp, quoteFlow.field);

      if (result.status === "advance") {
        return NextResponse.json({
          reply: getFieldPrompt(result.nextField),
          quoteFlow: {
            active: true,
            field: result.nextField,
            collected: result.collected,
            attempts: quoteFlow.attempts,
          },
        });
      }

      // result.status === "complete"
      const submitted = await submitQuote(request, result.collected, category);
      if (!submitted) {
        return NextResponse.json({
          reply:
            "Sorry, something went wrong submitting your quote request. Send any message and I'll try again, or give us a call.",
          quoteFlow: {
            active: true,
            field: RETRY_SUBMIT_FIELD,
            collected: result.collected,
            attempts: quoteFlow.attempts,
          },
        });
      }
      return NextResponse.json({
        reply:
          "You're all set! Your quote request has been submitted and our team will be in touch shortly. Anything else I can help with?",
        quoteFlow: null,
      });
    }

    if (detectsClosingIntent(lastUserMessage)) {
      return NextResponse.json({
        reply: "Great, glad I could help! Closing this chat now.",
        close: true,
      });
    }

    if (detectsBookingIntent(lastUserMessage)) {
      return NextResponse.json({
        reply: "You can book directly here:",
        booking: true,
      });
    }

    if (detectsQuoteIntent(lastUserMessage)) {
      const initialState = createInitialQuoteFlowState();
      return NextResponse.json({
        reply: getFieldPrompt(initialState.field),
        quoteFlow: initialState,
      });
    }

    // Older messages are cut rather than rejected: the widget keeps a too-long
    // message in its history after asking the customer to shorten it.
    const chatMessages = [
      { role: "system", content: buildSystemPrompt() },
      ...messages.map((m) =>
        m.role === "user"
          ? { ...m, content: m.content.slice(0, MAX_MESSAGE_LENGTH) }
          : m,
      ),
    ];

    let result = await requestGroqReply(chatMessages, apiKey, 1);
    if (result.retryable) {
      const delayMs = Math.min(
        Math.max(result.retryAfterMs || 0, GROQ_RETRY_DELAY_MS),
        GROQ_MAX_RETRY_DELAY_MS,
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      result = await requestGroqReply(chatMessages, apiKey, 2);
    }
    if (!result.reply) {
      return NextResponse.json({ reply: CHAT_FALLBACK_REPLY });
    }

    return NextResponse.json({ reply: guardReply(result.reply) });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: "something went wrong" },
      { status: 500 },
    );
  }
}
