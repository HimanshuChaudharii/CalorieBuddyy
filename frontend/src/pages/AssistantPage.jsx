import { useEffect, useRef, useState } from 'react';
import { Bot, Send, ShieldAlert, Sparkles, Trash2, User } from 'lucide-react';
import Layout from '../components/Layout';
import api from '../api/client';
import { useToast } from '../components/Toast';

const QUICK_PROMPTS = [
  'Is this meal healthy?',
  'What should I eat for breakfast?',
  'Suggest a high-protein vegetarian meal.',
  'How can I reduce my daily sugar intake?',
  'Suggest a low-calorie dinner.',
  'How much protein do I need daily?',
];

function renderInlineBold(text) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-extrabold text-white dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

function FormattedMessage({ content }) {
  const lines = String(content || '').split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1.5" />;
        if (trimmed.startsWith('### ')) {
          return (
            <h4 key={idx} className="pt-1 font-display text-sm font-extrabold text-[#60A5FA]">
              {renderInlineBold(trimmed.replace(/^###\s+/, ''))}
            </h4>
          );
        }
        if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#3B66F5]" />
              <span>{renderInlineBold(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(trimmed)}</p>;
      })}
    </div>
  );
}

export default function AssistantPage() {
  const { addToast } = useToast();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    api.get('/api/chat/history')
      .then(({ data }) => setMessages(data.messages || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text) => {
    const clean = (text ?? input).trim();
    if (!clean || sending) return;
    setInput('');
    setSending(true);

    const optimisticUser = { id: `tmp-${Date.now()}`, role: 'user', content: clean };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const { data } = await api.post('/api/chat/message', { message: clean });
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        data.user_message,
        data.assistant_message,
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
      addToast(err.response?.data?.detail || 'NutriBot failed to respond.', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    try {
      await api.delete('/api/chat/history');
      setMessages([]);
      addToast('Conversation cleared.');
    } catch {
      addToast('Failed to clear chat history.', 'error');
    }
  };

  return (
    <Layout
      title="NutriBot — AI Nutrition Assistant"
      subtitle="Personalized nutrition guidance aware of your profile & daily food diary"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-4">
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
          <span>
            <strong>Wellness Disclaimer:</strong> NutriBot offers general nutrition and meal-planning information based on your profile and food diary. It does not provide medical diagnoses, prescribe diets for medical conditions, or treat diseases.
          </span>
        </div>

        <div className="glass-card flex h-[560px] flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-white/[0.06]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3B66F5] text-white shadow-md shadow-blue-600/30">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">NutriBot Coach</h2>
                <p className="text-[11px] font-semibold text-[#3B66F5] dark:text-[#60A5FA]">
                  Personalized to your calorie &amp; macro goals
                </p>
              </div>
            </div>
            {messages.length > 0 && (
              <button onClick={handleClear} className="btn-secondary px-3 py-1.5 text-xs">
                <Trash2 className="h-3.5 w-3.5" />
                Clear Chat
              </button>
            )}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#3B66F5] dark:bg-[#3B66F5]/15 dark:text-[#60A5FA]">
                  <Sparkles className="h-7 w-7" />
                </div>
                <h3 className="mt-3 font-display text-base font-extrabold text-slate-900 dark:text-white">
                  Ask NutriBot Anything About Your Nutrition
                </h3>
                <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-[#8E92A0]">
                  Try one of the quick questions below to get tailored meal ideas, macro advice, or sugar-reduction tips.
                </p>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    msg.role === 'user'
                      ? 'bg-[#3B66F5] text-white'
                      : 'bg-blue-50 text-[#3B66F5] dark:bg-[#242630] dark:text-[#60A5FA]'
                  }`}
                >
                  {msg.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-[#3B66F5] text-sm font-medium text-white shadow-md shadow-blue-600/25'
                      : 'bg-slate-100 text-slate-800 dark:border dark:border-white/[0.06] dark:bg-[#22242C] dark:text-slate-100'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <span className="whitespace-pre-line">{msg.content}</span>
                  ) : (
                    <FormattedMessage content={msg.content} />
                  )}
                  {msg.is_demo && (
                    <span className="mt-2 block text-[10px] font-bold uppercase tracking-wider text-amber-500">
                      Demo Mode Response
                    </span>
                  )}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-2 text-xs font-semibold text-[#8E92A0]">
                <Bot className="h-4 w-4 animate-bounce text-[#3B66F5]" />
                NutriBot is thinking...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-slate-100 bg-slate-50/70 p-4 dark:border-white/[0.06] dark:bg-[#14151A]/80">
            <div className="mb-3 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-[#3B66F5] transition hover:bg-blue-50 active:scale-95 dark:border-white/[0.08] dark:bg-[#22242C] dark:text-[#60A5FA] dark:hover:border-[#3B66F5]/50 dark:hover:bg-[#2A2D38]"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask NutriBot about meals, protein, calories, or healthy swaps..."
                className="input-field"
              />
              <button type="submit" disabled={sending || !input.trim()} className="btn-primary shrink-0">
                <Send className="h-4 w-4" />
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </Layout>
  );
}
