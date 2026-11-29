"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { Bot, LoaderCircle, Send, UserRound } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase/client";
import { useNexoraLocale } from "../../lib/use-nexora-locale";

type Provider = "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq" | "xai" | "cohere" | "together" | "fireworks";
type Message = { role: "user" | "assistant"; content: string };
type Studio = "assistant" | "coding" | "software" | "web" | "games" | "cinema" | "series";

const words = {
 en:{kicker:"LIVE AI CHAT",title:"AI assistant",auto:"Auto · NEXORA CORE",empty:"How can I help you?",emptyDesc:"Write a request and choose an engine. Sign-in and a connected provider key are required.",busy:"The engine is writing...",placeholder:"Write a message to the assistant...",send:"Send message",foot:"API keys stay on the server and are never sent to the browser. Your provider may charge for generation.",login:"Sign in",noSupabase:"Supabase is not configured.",loginRequired:"Sign in first to use the assistant.",generic:"Something went wrong. Try again.",invalid:"Could not complete the request."},
 ar:{kicker:"محادثة مباشرة عبر API",title:"المساعد الذكي",auto:"تلقائي · NEXORA CORE",empty:"كيف أقدر أساعدك؟",emptyDesc:"اكتب طلبك، واختر المحرك المناسب. يلزم تسجيل الدخول وربط مفتاح المحرك.",busy:"المحرك يكتب الرد...",placeholder:"اكتب رسالتك للمساعد...",send:"إرسال الرسالة",foot:"مفاتيح API تبقى على الخادم ولا تُرسل إلى المتصفح. قد تُحتسب رسوم من مزود المحرك عند تفعيل المفتاح.",login:"تسجيل الدخول",noSupabase:"إعداد Supabase غير موجود بعد.",loginRequired:"سجّل الدخول أولاً لاستخدام المساعد.",generic:"حدث خطأ. حاول مرة أخرى.",invalid:"تعذر إكمال الطلب."},
 fr:{kicker:"CHAT IA EN DIRECT",title:"Assistant IA",auto:"Auto · NEXORA CORE",empty:"Comment puis-je vous aider ?",emptyDesc:"Écrivez votre demande et choisissez un moteur. Une connexion et une clé fournisseur sont nécessaires.",busy:"Le moteur rédige la réponse...",placeholder:"Écrivez un message à l’assistant...",send:"Envoyer le message",foot:"Les clés API restent sur le serveur et ne sont jamais envoyées au navigateur. Le fournisseur peut facturer la génération.",login:"Se connecter",noSupabase:"Supabase n’est pas configuré.",loginRequired:"Connectez-vous pour utiliser l’assistant.",generic:"Une erreur s’est produite. Réessayez.",invalid:"Impossible de terminer la demande."},
 es:{kicker:"CHAT IA EN DIRECTO",title:"Asistente de IA",auto:"Auto · NEXORA CORE",empty:"¿Cómo puedo ayudarte?",emptyDesc:"Escribe tu solicitud y elige un motor. Se requiere iniciar sesión y conectar una clave del proveedor.",busy:"El motor está escribiendo...",placeholder:"Escribe un mensaje para el asistente...",send:"Enviar mensaje",foot:"Las claves API permanecen en el servidor y nunca se envían al navegador. El proveedor puede cobrar por la generación.",login:"Iniciar sesión",noSupabase:"Supabase no está configurado.",loginRequired:"Inicia sesión para usar el asistente.",generic:"Ocurrió un error. Inténtalo de nuevo.",invalid:"No se pudo completar la solicitud."},
 de:{kicker:"LIVE-KI-CHAT",title:"KI-Assistent",auto:"Auto · NEXORA CORE",empty:"Wie kann ich dir helfen?",emptyDesc:"Schreibe deine Anfrage und wähle eine Engine. Anmeldung und ein verbundener Anbieterschlüssel sind erforderlich.",busy:"Die Engine schreibt...",placeholder:"Schreibe eine Nachricht an den Assistenten...",send:"Nachricht senden",foot:"API-Schlüssel bleiben auf dem Server und werden niemals an den Browser gesendet. Der Anbieter kann Generierungen berechnen.",login:"Anmelden",noSupabase:"Supabase ist nicht eingerichtet.",loginRequired:"Melde dich an, um den Assistenten zu verwenden.",generic:"Ein Fehler ist aufgetreten. Bitte erneut versuchen.",invalid:"Anfrage konnte nicht abgeschlossen werden."}
} as const;
export default function AIChat({ initialPrompt = "", studio = "assistant" }: { initialPrompt?: string; studio?: Studio }) {
  const { locale } = useNexoraLocale();
  const t = words[locale];
  const [provider, setProvider] = useState<Provider | "auto">("auto");
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [pendingRequest, setPendingRequest] = useState<{ prompt: string; id: string } | null>(null);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = prompt.trim();
    if (!value || busy) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { setNotice(t.noSupabase); return; }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) { setNotice(t.loginRequired); return; }
    const retrying = pendingRequest?.prompt === value;
    const requestId = retrying ? pendingRequest.id : crypto.randomUUID();
    const lastIsSameUserMessage = messages[messages.length - 1]?.role === "user" && messages[messages.length - 1]?.content === value;
    const next: Message[] = retrying || lastIsSameUserMessage ? messages : [...messages, { role: "user", content: value }];
    if (!retrying && !lastIsSameUserMessage) setMessages(next);
    setPendingRequest({ prompt: value, id: requestId });
    setPrompt(""); setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/ai/engine", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ task: "chat", provider, messages: next, studio, idempotencyKey: requestId })
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.retryWithNewKey === true || response.status >= 500) setPendingRequest(null);
        setPrompt(value);
        throw new Error(data.error || t.invalid);
      }
      setPendingRequest(null);
      setMessages((current) => [...current, { role: "assistant", content: data.answer }]);
    } catch (error) {
      setPrompt(value);
      setNotice(error instanceof Error ? error.message : t.generic);
    } finally { setBusy(false); }
  }

  return <section className="ai-chat-panel">
    <div className="ai-chat-head"><div><span className="section-kicker">{t.kicker}</span><h3>{t.title}</h3></div><select value={provider} onChange={(e) => { setProvider(e.target.value as Provider | "auto"); setPendingRequest(null); }} disabled={busy}><option value="auto">{t.auto}</option><option value="openai">OpenAI</option><option value="anthropic">Claude</option><option value="google">Gemini</option><option value="mistral">Mistral</option><option value="deepseek">DeepSeek</option><option value="groq">Groq</option><option value="xai">Grok (xAI)</option><option value="cohere">Cohere</option><option value="together">Together AI</option><option value="fireworks">Fireworks AI</option></select></div>
    <div className="ai-chat-messages">{messages.length === 0 ? <div className="ai-chat-empty"><Bot size={30} /><b>{t.empty}</b><span>{t.emptyDesc}</span></div> : messages.map((message, index) => <article className={message.role === "user" ? "chat-message user-message" : "chat-message assistant-message"} key={index}><span>{message.role === "user" ? <UserRound size={16} /> : <Bot size={16} />}</span><p>{message.content}</p></article>)}
      {busy && <div className="chat-loading"><LoaderCircle size={16} /> {t.busy}</div>}
    </div>
    {notice && <p className="chat-notice" role="status">{notice} {notice === t.loginRequired && <Link href="/login">{t.login}</Link>}</p>}
    <form className="ai-chat-form" onSubmit={send}><textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={t.placeholder} rows={2} disabled={busy} /><button type="submit" disabled={busy || !prompt.trim()} aria-label={t.send}>{busy ? <LoaderCircle size={18} /> : <Send size={18} />}</button></form>
    <p className="ai-chat-foot">{t.foot}</p>
  </section>;
}
