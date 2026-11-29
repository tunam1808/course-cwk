import { useId, useRef, useState } from "react";
import {
  FiAlertCircle,
  FiCheckCircle,
  FiLoader,
  FiPhone,
} from "react-icons/fi";
import {
  newRequestId,
  normalizePhone,
  sendLead,
  type LeadSource,
} from "@/lib/lead";

type State = { kind: "idle" | "sending" | "done" | "err"; text: string };

// Ô "Chưa tiện nhắn Zalo?". tone="dark" dùng ở khối cuối nền navy.
export default function LeadForm({
  source,
  tone = "light",
}: {
  source: LeadSource;
  tone?: "light" | "dark";
}) {
  const uid = useId();
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<State>({ kind: "idle", text: "" });
  const requestId = useRef(newRequestId());
  const busy = useRef(false);
  const website = useRef<HTMLInputElement>(null);

  // Người dùng sửa dữ liệu thì ẩn thông báo lỗi cũ
  const clearError = () => {
    if (state.kind === "err") setState({ kind: "idle", text: "" });
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current) return; // chống bấm liên tiếp
    const p = normalizePhone(phone);
    if (!p)
      return setState({
        kind: "err",
        text: "Số điện thoại chưa đúng. Ví dụ: 0912 345 678.",
      });
    if (!consent)
      return setState({
        kind: "err",
        text: "Bạn cần đánh dấu đồng ý trước khi gửi.",
      });

    busy.current = true;
    setState({ kind: "sending", text: "Đang gửi…" });
    const r = await sendLead({
      phone: p,
      source,
      requestId: requestId.current,
      website: website.current?.value || "",
    });
    busy.current = false;
    if (r.ok) {
      setState({
        kind: "done",
        text: "Đã nhận số của bạn. CWK sẽ gọi lại trong 24 giờ.",
      });
      setPhone("");
      setConsent(false);
      requestId.current = newRequestId(); // lần gửi sau là yêu cầu mới
    } else {
      // Giữ nguyên mã yêu cầu: gửi lại sau lỗi mạng không tạo dòng trùng
      setState({ kind: "err", text: r.message });
    }
  }

  const sending = state.kind === "sending";
  const dark = tone === "dark";
  const muted = dark ? "text-[#c7cfe0]" : "text-[#6e6e73]";
  const invalidPhone = state.kind === "err" && !normalizePhone(phone);

  return (
    <div
      className={`mx-auto text-center ${
        dark
          ? "mt-16 w-full max-w-[640px] border-t border-white/15 px-4 pt-12"
          : "my-16 w-[calc(100%-32px)] max-w-[760px] rounded-[32px] border border-black/5 bg-white px-5 py-10 shadow-[0_16px_48px_rgba(0,0,0,.08)] sm:px-14 sm:py-14"
      }`}
    >
      <h3
        className={`leading-tight font-semibold tracking-tight ${dark ? "text-[clamp(26px,4vw,36px)] text-white" : "text-[clamp(28px,5vw,44px)] text-[#1d1d1f]"}`}
      >
        Chưa tiện nhắn Zalo?
      </h3>
      <p
        className={`mx-auto mt-4 max-w-[34ch] text-[16px] leading-relaxed sm:max-w-none sm:text-[19px] ${muted}`}
      >
        Để lại số điện thoại, CWK gọi lại cho bạn trong 24 giờ.
      </p>

      <form onSubmit={submit} noValidate className="relative mt-8">
        <label htmlFor={uid + "-sdt"} className="sr-only">
          Số điện thoại
        </label>
        {/* Ô nhập và nút Gửi nằm chung một khung */}
        <div
          className={`flex flex-col gap-2 rounded-[28px] border bg-white p-2 transition-shadow focus-within:ring-4 sm:flex-row sm:items-center sm:rounded-full sm:pl-6 ${
            invalidPhone
              ? "border-[#ef4444] ring-4 ring-[#ef4444]/25"
              : `focus-within:ring-[#fff200]/40 ${dark ? "border-transparent" : "border-black/15"}`
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3 px-3 sm:px-0">
            <FiPhone
              className="h-[22px] w-[22px] shrink-0 text-[#8a94a8]"
              aria-hidden="true"
            />
            <input
              id={uid + "-sdt"}
              name="sdt"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={20}
              placeholder="Số điện thoại"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                clearError();
              }}
              disabled={sending}
              aria-invalid={invalidPhone || undefined}
              className="min-w-0 flex-1 border-0 bg-transparent py-3 text-left text-[18px] sm:text-[20px] text-[#001b42] outline-none placeholder:text-[#8a94a8] disabled:opacity-60"
            />
          </div>
          <button
            type="submit"
            disabled={sending}
            aria-busy={sending}
            className={`flex min-h-[56px] shrink-0 cursor-pointer items-center justify-center rounded-full px-5 text-[18px] font-semibold transition sm:min-w-[170px] disabled:cursor-wait disabled:opacity-70 ${
              dark
                ? "bg-[#fff200] text-[#001b42] hover:brightness-95"
                : "bg-[#001b42] text-white hover:bg-[#0a2d66]"
            }`}
          >
            {sending ? (
              <>
                <FiLoader className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span className="sr-only">Đang gửi</span>
              </>
            ) : (
              "Gửi số"
            )}
          </button>
        </div>
        {/* Bẫy bot: đẩy ra ngoài màn hình, người thật không thấy */}
        <input
          ref={website}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute -left-[9999px] h-px w-px opacity-0"
        />
      </form>

      <label
        className={`mt-5 flex cursor-pointer items-start justify-center gap-3 text-[15px] leading-snug ${muted}`}
      >
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            clearError();
          }}
          disabled={sending}
          className={`h-5 w-5 shrink-0 cursor-pointer ${dark ? "accent-[#fff200]" : "accent-[#001b42]"}`}
        />
        <span className="text-left">
          Tôi đồng ý để CWK dùng số này để liên hệ tư vấn.
        </span>
      </label>

      {/* Vùng thông báo luôn có mặt để trình đọc màn hình nhận được */}
      <div role="status" aria-live="polite">
        {(state.kind === "done" || state.kind === "err") && (
          <p
            className={`mt-4 flex items-start justify-center gap-2 rounded-2xl px-5 py-4 text-left text-[16px] leading-snug font-medium ${
              state.kind === "done"
                ? dark
                  ? "bg-[#22c55e]/15 text-[#86efac]"
                  : "bg-[#dcfce7] text-[#166534]"
                : dark
                  ? "bg-[#ef4444]/15 text-[#fca5a5]"
                  : "bg-[#fee2e2] text-[#b91c1c]"
            }`}
          >
            {state.kind === "done" ? (
              <FiCheckCircle className="mt-px h-[18px] w-[18px] shrink-0" />
            ) : (
              <FiAlertCircle className="mt-px h-[18px] w-[18px] shrink-0" />
            )}
            <span>{state.text}</span>
          </p>
        )}
      </div>

      <p className={`mt-5 text-[13px] opacity-70 ${muted}`}>
        CWK chỉ sử dụng số điện thoại của bạn để liên hệ tư vấn.
      </p>
    </div>
  );
}
